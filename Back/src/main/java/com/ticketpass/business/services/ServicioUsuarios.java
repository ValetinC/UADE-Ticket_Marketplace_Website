package com.ticketpass.business.services;

import com.ticketpass.business.ReglaNegocioException;
import com.ticketpass.business.correo.ServicioCorreo;
import com.ticketpass.data.entity.Usuario;
import com.ticketpass.data.repository.UsuarioRepository;
import com.ticketpass.dto.RegistroRequest;
import com.ticketpass.messaging.EventPublisher;
import com.ticketpass.messaging.eventos.SuscripcionActivada;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.mail.MailException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ServicioUsuarios {
    private static final Logger log = LoggerFactory.getLogger(ServicioUsuarios.class);
    public static final int MINUTOS_VALIDEZ_CODIGO = 15;
    static final int MAX_INTENTOS = 5;
    static final Duration ESPERA_ENTRE_ENVIOS = Duration.ofSeconds(60);

    private final UsuarioRepository usuarios;
    private final PasswordEncoder passwordEncoder;
    private final ServicioCorreo correo;
    private final EventPublisher eventos;
    private final boolean codigoEnLog;
    private final ServicioBandeja bandeja;
    private final SecureRandom azar = new SecureRandom();

    public ServicioUsuarios(UsuarioRepository usuarios, PasswordEncoder passwordEncoder, ServicioCorreo correo, EventPublisher eventos, @Value("${app.mail.codigo-en-log:false}") boolean codigoEnLog, ServicioBandeja bandeja) {
        this.bandeja = bandeja;
        this.usuarios = usuarios;
        this.passwordEncoder = passwordEncoder;
        this.correo = correo;
        this.eventos = eventos;
        this.codigoEnLog = codigoEnLog;
    }

    /** Codigo recien generado: el texto plano solo vive en memoria hasta enviarse; en la base queda el hash. */
    public record CodigoEmitido(Usuario usuario, String codigo) {}

    /**
     * Crea la cuenta sin validar y genera el codigo. Si el email ya estaba registrado pero nunca se valido,
     * se actualizan nombre y contrasena (por ejemplo, si la persona se equivoco y vuelve a registrarse).
     */
    @Transactional
    public CodigoEmitido registrar(RegistroRequest request) {
        var email = request.email().trim();
        var existente = usuarios.findByEmail(email);
        Usuario usuario;
        if (existente.isPresent()) {
            usuario = existente.get();
            if (usuario.isEmailVerificado())
                throw new ReglaNegocioException(HttpStatus.CONFLICT, "email-registrado", "Email ya registrado", "Ya existe una cuenta con ese correo. Iniciá sesión.");
            usuario.setNombre(request.nombre().trim());
            usuario.setPassword(passwordEncoder.encode(request.password()));
        } else {
            usuario = new Usuario(request.nombre().trim(), email, passwordEncoder.encode(request.password()), Usuario.Rol.CLIENTE);
            usuario.setEmailVerificado(false);
            usuario = usuarios.save(usuario);
        }
        return emitirCodigo(usuario);
    }

    /** Codigo nuevo para una cuenta sin validar. Vacio si el email no existe o ya esta validado (no se revela cual). */
    @Transactional
    public Optional<CodigoEmitido> nuevoCodigo(String email) {
        var usuario = usuarios.findByEmail(email.trim()).filter(u -> !u.isEmailVerificado());
        if (usuario.isEmpty()) return Optional.empty();
        var enviado = usuario.get().getCodigoEnviado();
        if (enviado != null && enviado.plus(ESPERA_ENTRE_ENVIOS).isAfter(LocalDateTime.now()))
            throw new ReglaNegocioException(HttpStatus.TOO_MANY_REQUESTS, "espera-reenvio", "Esperá un momento",
                "Ya te enviamos un código hace instantes. Podés pedir otro en un minuto.");
        return Optional.of(emitirCodigo(usuario.get()));
    }

    /** Envia el codigo por correo. Si el servidor de correo falla, la cuenta queda creada y se puede pedir otro codigo. */
    public boolean enviarCodigo(CodigoEmitido emitido) {
        try {
            correo.enviarCodigoVerificacion(emitido.usuario(), emitido.codigo(), MINUTOS_VALIDEZ_CODIGO);
            return true;
        } catch (MailException e) {
            log.warn("No se pudo enviar el codigo de verificacion a {}: {}", emitido.usuario().getEmail(), e.getMessage());
            if (codigoEnLog) log.warn("[SOLO DESARROLLO] Codigo de verificacion para {}: {}", emitido.usuario().getEmail(), emitido.codigo());
            return false;
        }
    }

    /** Valida el codigo. Los intentos fallidos se guardan aunque se responda con error. */
    @Transactional(noRollbackFor = ReglaNegocioException.class)
    public Usuario verificar(String email, String codigo) {
        var usuario = usuarios.findByEmail(email.trim())
            .orElseThrow(() -> new ReglaNegocioException(HttpStatus.BAD_REQUEST, "codigo-incorrecto", "Código incorrecto", "El código no es válido."));
        if (usuario.isEmailVerificado()) return usuario;
        if (usuario.getCodigoVerificacionHash() == null || usuario.getIntentosCodigo() >= MAX_INTENTOS)
            throw new ReglaNegocioException(HttpStatus.TOO_MANY_REQUESTS, "demasiados-intentos", "Demasiados intentos", "Pedí un código nuevo para continuar.");
        if (usuario.getCodigoVence().isBefore(LocalDateTime.now()))
            throw new ReglaNegocioException(HttpStatus.GONE, "codigo-vencido", "Código vencido", "El código venció. Pedí uno nuevo.");
        if (codigo == null || !passwordEncoder.matches(codigo.trim(), usuario.getCodigoVerificacionHash())) {
            usuario.setIntentosCodigo(usuario.getIntentosCodigo() + 1);
            int quedan = MAX_INTENTOS - usuario.getIntentosCodigo();
            throw new ReglaNegocioException(HttpStatus.BAD_REQUEST, "codigo-incorrecto", "Código incorrecto",
                quedan > 0 ? "El código no coincide. Te quedan " + quedan + (quedan == 1 ? " intento." : " intentos.") : "El código no coincide. Pedí un código nuevo.");
        }
        usuario.setEmailVerificado(true);
        usuario.limpiarCodigo();
        bandeja.crear(usuario.getId(), "cuenta", "¡Bienvenido a TicketPass, " + usuario.getNombre() + "!",
            "Tu correo quedó validado. Desde tu perfil podés suscribirte a promociones, noticias y sorteos.", "perfil", "bienvenida:" + usuario.getId());
        return usuario;
    }

    @Transactional
    public Usuario actualizarNombre(String email, String nombre) {
        var usuario = buscarPorEmail(email);
        usuario.setNombre(nombre.trim());
        return usuario;
    }

    /** Resultado de cambiar las suscripciones: el usuario y los temas que se activaron recien. */
    public record CambioSuscripciones(Usuario usuario, List<String> nuevas) {}

    @Transactional
    public CambioSuscripciones actualizarSuscripciones(String email, boolean noticias, boolean promociones, boolean sorteos) {
        var usuario = buscarPorEmail(email);
        var nuevas = new ArrayList<String>();
        if (noticias && !usuario.isSuscritoNoticias()) nuevas.add("noticias");
        if (promociones && !usuario.isSuscritoPromociones()) nuevas.add("promociones");
        if (sorteos && !usuario.isSuscritoSorteos()) nuevas.add("sorteos de entradas");
        usuario.setSuscritoNoticias(noticias);
        usuario.setSuscritoPromociones(promociones);
        usuario.setSuscritoSorteos(sorteos);
        // La confirmacion por correo es asincronica: el cambio responde al instante y el mail sale por el broker
        if (!nuevas.isEmpty()) eventos.publicar(new SuscripcionActivada(usuario.getId(), usuario.getEmail(), usuario.getNombre(), nuevas));
        return new CambioSuscripciones(usuario, nuevas);
    }

    public Usuario buscarPorEmail(String email) {
        return usuarios.findByEmail(email).orElseThrow(() -> new IllegalArgumentException("Credenciales inválidas"));
    }

    private CodigoEmitido emitirCodigo(Usuario usuario) {
        var codigo = String.format("%06d", azar.nextInt(1_000_000));
        var ahora = LocalDateTime.now();
        usuario.nuevoCodigo(passwordEncoder.encode(codigo), ahora, ahora.plusMinutes(MINUTOS_VALIDEZ_CODIGO));
        return new CodigoEmitido(usuario, codigo);
    }
}

package com.ticketpass.business.services;

import com.ticketpass.business.ReglaNegocioException;
import com.ticketpass.data.entity.EnvioManual;
import com.ticketpass.data.entity.Usuario;
import com.ticketpass.data.repository.EnvioManualRepository;
import com.ticketpass.data.repository.UsuarioRepository;
import com.ticketpass.dto.CorreoDtos.Audiencia;
import com.ticketpass.dto.CorreoDtos.Destinatario;
import com.ticketpass.dto.CorreoDtos.EnvioRequest;
import com.ticketpass.dto.CorreoDtos.EnvioResponse;
import com.ticketpass.messaging.EventPublisher;
import com.ticketpass.messaging.eventos.CorreoManual;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Correos que el admin escribe desde el panel. No se mandan aca: se registra el envio y se publica un CorreoManual por
 * destinatario en el outbox, en la misma transaccion. El consumidor de correos los manda de a uno, con los mismos
 * reintentos y DLQ que el resto de los correos.
 */
@Service
public class ServicioCorreosManuales {
    private static final Map<String, String> TEMAS = Map.of("noticias", "noticias", "promociones", "promociones", "sorteos", "sorteos de entradas");
    private final UsuarioRepository usuarios;
    private final EnvioManualRepository envios;
    private final EventPublisher publicador;

    public ServicioCorreosManuales(UsuarioRepository usuarios, EnvioManualRepository envios, EventPublisher publicador) {
        this.usuarios = usuarios; this.envios = envios; this.publicador = publicador;
    }

    @Transactional(readOnly = true)
    public Audiencia audiencia() {
        var clientes = usuarios.findAll().stream().filter(u -> u.getRol() == Usuario.Rol.CLIENTE)
            .sorted(Comparator.comparing(Usuario::getNombre, String.CASE_INSENSITIVE_ORDER)).toList();
        var verificados = clientes.stream().filter(Usuario::isEmailVerificado).toList();
        return new Audiencia(
            verificados.stream().filter(Usuario::isSuscritoNoticias).count(),
            verificados.stream().filter(Usuario::isSuscritoPromociones).count(),
            verificados.stream().filter(Usuario::isSuscritoSorteos).count(),
            clientes.stream().map(u -> new Destinatario(u.getNombre(), u.getEmail(), u.isEmailVerificado(),
                u.isSuscritoNoticias(), u.isSuscritoPromociones(), u.isSuscritoSorteos())).toList());
    }

    @Transactional(readOnly = true)
    public List<EnvioResponse> historial() { return envios.findTop20ByOrderByFechaDesc().stream().map(ServicioCorreosManuales::respuesta).toList(); }

    @Transactional
    public EnvioResponse enviar(EnvioRequest pedido, String autor) {
        String textoBoton = vacio(pedido.textoBoton()) ? null : pedido.textoBoton().trim();
        String urlBoton = vacio(pedido.urlBoton()) ? null : pedido.urlBoton().trim();
        if (textoBoton != null && urlBoton == null) throw invalido("Si el correo lleva botón, completá también el enlace.");
        String asunto = pedido.asunto().trim(), mensaje = pedido.mensaje().strip();

        // Cada destinatario: correo, nombre (si tiene cuenta) y por que recibe el correo
        record Para(String email, String nombre, String motivo) {}
        var para = new ArrayList<Para>();
        String destino;
        if ("persona".equals(pedido.destino())) {
            if (vacio(pedido.email())) throw invalido("Indicá el correo del destinatario.");
            String email = pedido.email().trim().toLowerCase();
            var cuenta = usuarios.findByEmail(email);
            para.add(new Para(email, cuenta.map(Usuario::getNombre).orElse(null), "Te escribe el equipo de TicketPass."));
            destino = cuenta.map(u -> u.getNombre() + " <" + email + ">").orElse(email);
        } else {
            var temas = pedido.temas() == null ? List.<String>of() : pedido.temas().stream().distinct().toList();
            if (temas.isEmpty()) throw invalido("Elegí al menos un tema de suscripción.");
            // Solo cuentas con el correo validado: a una direccion sin confirmar no se le mandan promociones
            for (var u : usuarios.findAll()) {
                if (u.getRol() != Usuario.Rol.CLIENTE || !u.isEmailVerificado()) continue;
                var suyos = temas.stream().filter(t -> suscripto(u, t)).map(TEMAS::get).toList();
                if (suyos.isEmpty()) continue;
                para.add(new Para(u.getEmail(), u.getNombre(), "Recibís este correo porque estás suscripto a " + String.join(", ", suyos)
                    + ". Podés darte de baja cuando quieras desde tu perfil en TicketPass."));
            }
            if (para.isEmpty()) throw new ReglaNegocioException(HttpStatus.UNPROCESSABLE_ENTITY, "sin-destinatarios", "Sin destinatarios",
                "Todavía no hay nadie suscripto a esos temas (con el correo validado).");
            destino = "Suscriptores de " + String.join(", ", temas.stream().map(TEMAS::get).toList());
        }

        var envio = envios.save(new EnvioManual(asunto, destino, para.size(), autor));
        for (var p : para) publicador.publicar(new CorreoManual(envio.getId(), p.email(), p.nombre(), asunto, mensaje, textoBoton, urlBoton, p.motivo()));
        return respuesta(envio);
    }

    private static boolean suscripto(Usuario u, String tema) {
        return switch (tema) {
            case "noticias" -> u.isSuscritoNoticias();
            case "promociones" -> u.isSuscritoPromociones();
            case "sorteos" -> u.isSuscritoSorteos();
            default -> false;
        };
    }

    private static boolean vacio(String s) { return s == null || s.isBlank(); }

    private static ReglaNegocioException invalido(String detalle) {
        return new ReglaNegocioException(HttpStatus.BAD_REQUEST, "correo-invalido", "Correo incompleto", detalle);
    }

    private static EnvioResponse respuesta(EnvioManual e) {
        return new EnvioResponse(e.getId(), e.getFecha(), e.getAsunto(), e.getDestino(), e.getDestinatarios(), e.getEnviados(), e.getAutor());
    }
}

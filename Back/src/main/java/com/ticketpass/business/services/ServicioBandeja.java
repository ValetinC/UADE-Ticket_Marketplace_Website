package com.ticketpass.business.services;

import com.ticketpass.business.ReglaNegocioException;
import com.ticketpass.data.entity.Notificacion;
import com.ticketpass.data.entity.Usuario;
import com.ticketpass.data.repository.NotificacionRepository;
import com.ticketpass.data.repository.UsuarioRepository;
import com.ticketpass.dto.NotificacionDtos.Bandeja;
import com.ticketpass.dto.NotificacionDtos.NotificacionResponse;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Notificaciones de la campanita, de cada usuario. Las de compras, cambios de eventos, reintegros, suscripciones y
 * correos del admin las crea el consumidor del topico (NotificacionesWorker); las de reseñas y bienvenida, el caso
 * de uso correspondiente.
 */
@Service
public class ServicioBandeja {
    private final NotificacionRepository notificaciones;
    private final UsuarioRepository usuarios;

    public ServicioBandeja(NotificacionRepository notificaciones, UsuarioRepository usuarios) {
        this.notificaciones = notificaciones; this.usuarios = usuarios;
    }

    /** Crea la notificacion salvo que ya exista una con la misma clave (mensaje entregado dos veces). */
    @Transactional
    public void crear(Long usuarioId, String tipo, String titulo, String mensaje, String destino, String clave) {
        if (clave != null && notificaciones.existsByClave(clave)) return;
        notificaciones.save(new Notificacion(usuarioId, tipo, titulo, mensaje, destino, clave));
    }

    /** Para eventos que traen el correo y no el id del usuario. Si no tiene cuenta, no hay campanita que avisar. */
    @Transactional
    public void crearPorEmail(String email, String tipo, String titulo, String mensaje, String destino, String clave) {
        usuarios.findByEmail(email).ifPresent(u -> crear(u.getId(), tipo, titulo, mensaje, destino, clave));
    }

    /** Aviso para todas las cuentas de administracion (por ejemplo, una reseña reportada). */
    @Transactional
    public void avisarAdmins(String titulo, String mensaje, String destino) {
        usuarios.findAll().stream().filter(u -> u.getRol() == Usuario.Rol.ADMIN)
            .forEach(u -> notificaciones.save(new Notificacion(u.getId(), "admin", titulo, mensaje, destino, null)));
    }

    @Transactional(readOnly = true)
    public Bandeja bandeja(String email) {
        var u = usuario(email);
        return new Bandeja(notificaciones.countByUsuarioIdAndLeidaFalse(u.getId()),
            notificaciones.findTop30ByUsuarioIdOrderByFechaDescIdDesc(u.getId()).stream().map(NotificacionResponse::from).toList());
    }

    @Transactional
    public Bandeja marcarTodasLeidas(String email) {
        notificaciones.marcarTodasLeidas(usuario(email).getId());
        return bandeja(email);
    }

    @Transactional
    public Bandeja marcarLeida(String email, Long id) {
        var u = usuario(email);
        var n = notificaciones.findById(id).filter(x -> x.getUsuarioId().equals(u.getId()))
            .orElseThrow(() -> new ReglaNegocioException(HttpStatus.NOT_FOUND, "notificacion-no-encontrada", "Notificación no encontrada", "La notificación no existe."));
        n.marcarLeida();
        return bandeja(email);
    }

    private Usuario usuario(String email) {
        return usuarios.findByEmail(email).orElseThrow(() -> new ReglaNegocioException(HttpStatus.UNAUTHORIZED, "sesion-invalida", "Sesión inválida", "Volvé a iniciar sesión."));
    }
}

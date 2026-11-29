package com.ticketpass.business.services;

import com.ticketpass.business.ReglaNegocioException;
import com.ticketpass.data.entity.Resena;
import com.ticketpass.data.entity.Usuario;
import com.ticketpass.data.entity.ValoracionResena;
import com.ticketpass.data.repository.ResenaRepository;
import com.ticketpass.data.repository.UsuarioRepository;
import com.ticketpass.data.repository.VentaRepository;
import com.ticketpass.dto.ResenaDtos.ModeracionRequest;
import com.ticketpass.dto.ResenaDtos.ResenaRequest;
import com.ticketpass.dto.ResenaDtos.ResenaResponse;
import java.util.List;
import java.util.function.Predicate;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Reseñas de eventos: las escriben los clientes, las valora la comunidad y las responde/modera la administracion. */
@Service
public class ServicioResenas implements IGestorResenas {

    private final ResenaRepository resenas;
    private final UsuarioRepository usuarios;
    private final VentaRepository ventas;
    private final IGestorEventos eventos;
    private final ServicioBandeja bandeja;

    public ServicioResenas(ResenaRepository resenas, UsuarioRepository usuarios, VentaRepository ventas, IGestorEventos eventos, ServicioBandeja bandeja) {
        this.resenas = resenas; this.usuarios = usuarios; this.ventas = ventas; this.eventos = eventos; this.bandeja = bandeja;
    }

    /** Reseñas visibles (no ocultas), de un evento o de todos, de la mas nueva a la mas vieja. */
    @Transactional(readOnly = true)
    public List<ResenaResponse> listar(Long eventoId, String email) {
        var actual = usuarioOpcional(email);
        var lista = eventoId == null ? resenas.findByOcultaFalseOrderByFechaDescIdDesc() : resenas.findByEventoIdAndOcultaFalseOrderByFechaDescIdDesc(eventoId);
        return lista.stream().map(r -> ResenaResponse.from(r, actual)).toList();
    }

    @Transactional
    public ResenaResponse crear(String email, Long eventoId, ResenaRequest pedido) {
        var usuario = usuario(email);
        boolean comproElEvento = ventas.findByUsuarioEmailOrderByFechaDesc(email).stream()
            .anyMatch(v -> v.getEvento().getId().equals(eventoId) && v.getEstado() == com.ticketpass.data.entity.Venta.Estado.CONFIRMADA);
        if (!comproElEvento)
            throw new ReglaNegocioException(HttpStatus.FORBIDDEN, "evento-sin-ticket", "No compraste este evento",
                "Solo podés reseñar eventos que tengan una entrada confirmada en Mis Tickets.");
        if (resenas.existsByUsuarioIdAndEventoId(usuario.getId(), eventoId))
            throw new ReglaNegocioException(HttpStatus.CONFLICT, "resena-ya-existente", "Ya reseñaste este evento",
                "Solo podés publicar una reseña por evento.");
        var resena = resenas.save(new Resena(eventos.buscar(eventoId), usuario, usuario.getNombre(), pedido.rating(), pedido.comentario().trim()));
        return ResenaResponse.from(resena, usuario);
    }

    @Transactional
    public ResenaResponse editar(String email, Long id, ResenaRequest pedido) {
        var usuario = usuario(email);
        var resena = propia(buscar(id), usuario);
        resena.editar(pedido.rating(), pedido.comentario().trim());
        return ResenaResponse.from(resena, usuario);
    }

    @Transactional
    public void eliminar(String email, Long id) {
        resenas.delete(propia(buscar(id), usuario(email)));
    }

    @Transactional
    public void reportar(String email, Long id, String motivo) {
        var resena = buscar(id);
        if (resena.esDe(usuario(email)))
            throw new ReglaNegocioException(HttpStatus.CONFLICT, "resena-propia", "Reseña propia", "No podés reportar tu propia reseña.");
        resena.reportar(motivo);
        bandeja.avisarAdmins("Reseña reportada", resena.getAutor() + " sobre " + resena.getEvento().getTitulo() + ": \"" + resena.getComentario() + "\"", "admin:resenas");
    }

    /** Votar "util" / "no-util", o quitar el voto con null. No se vota la reseña propia. */
    @Transactional
    public ResenaResponse valorar(String email, Long id, String valor) {
        var usuario = usuario(email);
        var resena = buscar(id);
        if (resena.esDe(usuario))
            throw new ReglaNegocioException(HttpStatus.CONFLICT, "resena-propia", "Reseña propia", "No podés valorar tu propia reseña.");
        var existente = resena.getValoraciones().stream().filter(v -> v.getUsuario().getId().equals(usuario.getId())).findFirst();
        if (valor == null) existente.ifPresent(v -> resena.getValoraciones().remove(v));
        else if (existente.isPresent()) existente.get().setUtil("util".equals(valor));
        else resena.getValoraciones().add(new ValoracionResena(resena, usuario, "util".equals(valor)));
        return ResenaResponse.from(resena, usuario);
    }

    // ---------- Administracion ----------

    @Transactional(readOnly = true)
    public List<ResenaResponse> listarAdmin(IGestorResenas.FiltroAdmin filtro) {
        Predicate<Resena> criterio = switch (filtro) {
            case SIN_RESPUESTA -> r -> !r.isOculta() && r.getRespuesta() == null;
            case REPORTADAS -> Resena::isReportada;
            case OCULTAS -> Resena::isOculta;
            case TODAS -> r -> true;
        };
        return resenas.findAllByOrderByFechaDescIdDesc().stream().filter(criterio).map(r -> ResenaResponse.from(r, null)).toList();
    }

    /** Responde (o corrige la respuesta) en nombre de TicketPass. */
    @Transactional
    public ResenaResponse responder(Long id, String texto) {
        var resena = buscar(id);
        resena.responder(texto.trim());
        if (resena.getUsuario() != null)
            bandeja.crear(resena.getUsuario().getId(), "resena", "TicketPass respondió tu reseña",
                "Sobre " + resena.getEvento().getTitulo() + ": \"" + texto.trim() + "\"", "evento:" + resena.getEvento().getId(), null);
        return ResenaResponse.from(resena, null);
    }

    @Transactional
    public ResenaResponse borrarRespuesta(Long id) {
        var resena = buscar(id);
        resena.responder(null);
        return ResenaResponse.from(resena, null);
    }

    @Transactional
    public ResenaResponse moderar(Long id, ModeracionRequest pedido) {
        var resena = buscar(id);
        if (pedido.oculta() != null) resena.setOculta(pedido.oculta());
        if (Boolean.TRUE.equals(pedido.descartarReporte())) resena.descartarReporte();
        return ResenaResponse.from(resena, null);
    }

    private Resena buscar(Long id) {
        return resenas.findById(id).orElseThrow(() ->
            new ReglaNegocioException(HttpStatus.NOT_FOUND, "resena-no-encontrada", "Reseña no encontrada", "No existe la reseña " + id + "."));
    }

    private static Resena propia(Resena resena, Usuario usuario) {
        if (!resena.esDe(usuario))
            throw new ReglaNegocioException(HttpStatus.FORBIDDEN, "resena-ajena", "Reseña de otra persona", "Solo podés modificar tus propias reseñas.");
        return resena;
    }

    private Usuario usuario(String email) {
        return usuarios.findByEmail(email).orElseThrow(() -> new ReglaNegocioException(HttpStatus.UNAUTHORIZED, "sin-sesion", "Sin sesion", "Iniciá sesión de nuevo."));
    }

    private Usuario usuarioOpcional(String email) { return email == null ? null : usuarios.findByEmail(email).orElse(null); }
}

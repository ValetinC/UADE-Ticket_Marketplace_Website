package com.ticketpass.business.services;

import com.ticketpass.business.ReglaNegocioException;
import com.ticketpass.dto.EventoRequest;
import java.math.BigDecimal;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;

import com.ticketpass.data.entity.Evento;
import com.ticketpass.data.repository.EventoRepository;
import com.ticketpass.data.repository.ResenaRepository;
import com.ticketpass.data.repository.VentaRepository;
import com.ticketpass.dto.EventoResponse;
import com.ticketpass.dto.AsientoResponse;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;

@Service
public class ServicioEventos {
    private final EventoRepository eventos;
    private final VentaRepository ventas;
    private final ResenaRepository resenas;
    private final com.ticketpass.messaging.EventPublisher publisher;
    private final ServicioReintegros reintegros;
    private final ServicioSectores sectores;
    public ServicioEventos(EventoRepository eventos, VentaRepository ventas, ResenaRepository resenas, com.ticketpass.messaging.EventPublisher publisher, ServicioReintegros reintegros, ServicioSectores sectores) {
        this.eventos = eventos; this.ventas = ventas; this.resenas = resenas; this.publisher = publisher; this.reintegros = reintegros; this.sectores = sectores;
    }
    /** Cartelera publica: eventos activos y no cancelados (los suspendidos se muestran con "fecha a confirmar"). */
    public List<EventoResponse> listar(String categoria) {
        return (categoria == null || categoria.isBlank() ? eventos.findByActivoTrue() : eventos.findByCategoriaIgnoreCaseAndActivoTrue(categoria)).stream()
            .filter(e -> e.getSituacion() != Evento.Situacion.CANCELADO).map(EventoResponse::from).toList();
    }

    /** Detalle publico: un evento dado de baja responde 404 como si no existiera. */
    public Evento buscar(Long id) { return eventos.findById(id).filter(Evento::isActivo).orElseThrow(() -> noEncontrado(id)); }

    public Evento buscarIncluyendoBajas(Long id) { return eventos.findById(id).orElseThrow(() -> noEncontrado(id)); }

    @Transactional
    public Evento crear(EventoRequest r) {
        var evento = new Evento(r.titulo().trim(), r.artista().trim(), r.venue().trim(), r.ciudad().trim(), r.fecha(), r.hora(), r.categoria(), BigDecimal.ZERO, 0,
            r.descripcion(), r.imagenId(), BigDecimal.ZERO, 0);
        sectores.aplicar(evento, r.sectores());
        evento.setActivo(r.activo() == null || r.activo());
        evento.setContenido(limpio(r.logoUrl()), limpio(r.lineupUrl()), limpio(r.lineup()), limpio(r.galeria()), limpio(r.sitioOficial()));
        return eventos.save(evento);
    }

    @Transactional
    public Evento actualizar(Long id, EventoRequest r) {
        var evento = buscarIncluyendoBajas(id);
        evento.actualizar(r.titulo().trim(), r.artista().trim(), r.venue().trim(), r.ciudad().trim(), r.fecha(), r.hora(), r.categoria(),
            r.descripcion(), r.imagenId());
        sectores.aplicar(evento, r.sectores());
        if (r.activo() != null) evento.setActivo(r.activo());
        evento.setContenido(limpio(r.logoUrl()), limpio(r.lineupUrl()), limpio(r.lineup()), limpio(r.galeria()), limpio(r.sitioOficial()));
        return evento;
    }

    /** Baja logica: el evento deja de venderse; las entradas ya vendidas siguen siendo validas. */
    @Transactional
    public void darDeBaja(Long id) { buscarIncluyendoBajas(id).setActivo(false); }

    /**
     * Eliminacion definitiva: solo de un evento ya dado de baja y sin entradas vendidas (borrarlo dejaria a los
     * compradores sin sus entradas). Se borran tambien sus reseñas.
     */
    @Transactional
    public void eliminarDefinitivo(Long id) {
        var evento = buscarIncluyendoBajas(id);
        if (evento.isActivo())
            throw new ReglaNegocioException(HttpStatus.CONFLICT, "evento-activo", "Evento activo",
                "Primero dá de baja \"" + evento.getTitulo() + "\"; recién ahí se puede eliminar.");
        int vendidas = ventas.findByEventoId(id).stream().mapToInt(com.ticketpass.data.entity.Venta::getCantidad).sum();
        if (vendidas > 0)
            throw new ReglaNegocioException(HttpStatus.CONFLICT, "evento-con-ventas", "Evento con entradas vendidas",
                "\"" + evento.getTitulo() + "\" tiene " + vendidas + (vendidas == 1 ? " entrada vendida" : " entradas vendidas")
                    + ": no se puede eliminar porque sus compradores perderían sus entradas. Queda dado de baja.");
        resenas.deleteAll(resenas.findByEventoId(id));
        eventos.delete(evento);
    }

    // ---------- Suspension, reprogramacion y cancelacion ----------
    // Cada cambio se guarda junto con un aviso por compra en el outbox (misma transaccion): el mail sale por el broker.

    @Transactional
    public Evento suspender(Long id, String motivo) {
        var evento = buscarIncluyendoBajas(id);
        if (evento.getSituacion() == Evento.Situacion.CANCELADO || evento.getSituacion() == Evento.Situacion.SUSPENDIDO)
            throw transicionInvalida(evento, "suspender");
        var anterior = new java.time.LocalDate[] { evento.getFecha() };
        evento.suspender(limpio(motivo));
        avisar(evento, "SUSPENDIDO", anterior[0], evento.getHora(), null, null);
        return evento;
    }

    @Transactional
    public Evento reprogramar(Long id, java.time.LocalDate fecha, String hora) {
        var evento = buscarIncluyendoBajas(id);
        if (evento.getSituacion() == Evento.Situacion.CANCELADO) throw transicionInvalida(evento, "reprogramar");
        if (fecha.isBefore(java.time.LocalDate.now(ServicioVentas.ZONA)))
            throw new ReglaNegocioException(HttpStatus.BAD_REQUEST, "fecha-pasada", "Fecha pasada", "La nueva fecha tiene que ser hoy o más adelante.");
        var fechaAnterior = evento.getFecha();
        var horaAnterior = evento.getHora();
        evento.reprogramar(fecha, hora);
        avisar(evento, "REPROGRAMADO", fechaAnterior, horaAnterior, fecha, hora);
        return evento;
    }

    /** Cancela el evento y encola un reintegro por cada compra confirmada (cola punto a punto). */
    @Transactional
    public Evento cancelar(Long id, String motivo) {
        var evento = buscarIncluyendoBajas(id);
        if (evento.getSituacion() == Evento.Situacion.CANCELADO) throw transicionInvalida(evento, "cancelar");
        evento.cancelar(limpio(motivo));
        for (var venta : ventas.findByEventoId(id)) {
            if (venta.getEstado() == com.ticketpass.data.entity.Venta.Estado.REINTEGRADA) continue;
            aviso(venta, "CANCELADO", evento.getFecha(), evento.getHora(), null, null);
            reintegros.encolar(venta, "Evento cancelado");
        }
        return evento;
    }

    private void avisar(Evento evento, String cambio, java.time.LocalDate fechaAnterior, String horaAnterior, java.time.LocalDate fechaNueva, String horaNueva) {
        for (var venta : ventas.findByEventoId(evento.getId()))
            if (venta.getEstado() == com.ticketpass.data.entity.Venta.Estado.CONFIRMADA) aviso(venta, cambio, fechaAnterior, horaAnterior, fechaNueva, horaNueva);
    }

    private void aviso(com.ticketpass.data.entity.Venta venta, String cambio, java.time.LocalDate fechaAnterior, String horaAnterior, java.time.LocalDate fechaNueva, String horaNueva) {
        var u = venta.getUsuario();
        var e = venta.getEvento();
        publisher.publicar(new com.ticketpass.messaging.eventos.AvisoCambioEvento(venta.getId(), u.getEmail(), u.getNombre(), cambio, e.getId(), e.getTitulo(),
            fechaAnterior, horaAnterior, fechaNueva, horaNueva, e.getMotivoSituacion(), venta.getCantidad(), venta.getTotal()));
    }

    private static String limpio(String texto) { return texto == null || texto.isBlank() ? null : texto.trim(); }

    private static ReglaNegocioException transicionInvalida(Evento evento, String accion) {
        String estado = switch (evento.getSituacion()) { case SUSPENDIDO -> "suspendido"; case CANCELADO -> "cancelado"; case REPROGRAMADO -> "reprogramado"; default -> "a la venta"; };
        return new ReglaNegocioException(HttpStatus.CONFLICT, "cambio-no-permitido", "Cambio no permitido",
            "No se puede " + accion + " \"" + evento.getTitulo() + "\": está " + estado + ".");
    }

    private static ReglaNegocioException noEncontrado(Long id) {
        return new ReglaNegocioException(HttpStatus.NOT_FOUND, "evento-no-encontrado", "Evento no encontrado", "No existe el evento " + id + ".");
    }
    public List<AsientoResponse> asientosDisponibles(Long id) {
        var evento = buscar(id);
        if (!evento.isAsientosNumerados()) return List.of();
        // Los asientos de una compra reintegrada vuelven a estar libres
        Set<String> ocupados = ventas.findByEventoId(id).stream()
            .filter(venta -> venta.getEstado() != com.ticketpass.data.entity.Venta.Estado.REINTEGRADA)
            .flatMap(venta -> venta.getAsientos().stream())
            .collect(Collectors.toSet());
        var asientos = new java.util.ArrayList<AsientoResponse>();
        for (var sector : evento.getSectores()) {
            if (!sector.isNumerado()) continue;
            for (int f = 0; f < sector.getFilas(); f++)
                for (int numero = 1; numero <= sector.getAsientosPorFila(); numero++) {
                    String fila = MapaAsientos.fila(f), asiento = "%s-%s-%02d".formatted(sector.getCodigo(), fila, numero);
                    asientos.add(new AsientoResponse(asiento, sector.getCodigo(), fila, numero, !ocupados.contains(asiento)));
                }
        }
        return asientos;
    }
}

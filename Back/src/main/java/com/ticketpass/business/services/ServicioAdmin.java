package com.ticketpass.business.services;

import com.ticketpass.data.entity.EventoOutbox;
import com.ticketpass.data.entity.Usuario;
import com.ticketpass.data.entity.Venta;
import com.ticketpass.data.repository.EventoOutboxRepository;
import com.ticketpass.data.repository.EventoRepository;
import com.ticketpass.data.repository.FalloConsumoRepository;
import com.ticketpass.data.repository.NotificacionRegistroRepository;
import com.ticketpass.data.repository.ResenaRepository;
import com.ticketpass.data.repository.UsuarioRepository;
import com.ticketpass.data.repository.VentaRepository;
import com.ticketpass.dto.AdminDtos.*;
import com.ticketpass.messaging.MessagingConfig;
import com.ticketpass.messaging.MonitorBroker;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.function.Predicate;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Datos del panel de administracion: resumen de ventas y estado de la integracion asincronica. */
@Service
public class ServicioAdmin {
    private final VentaRepository ventas;
    private final EventoRepository eventos;
    private final UsuarioRepository usuarios;
    private final EventoOutboxRepository outbox;
    private final NotificacionRegistroRepository notificaciones;
    private final MonitorBroker broker;
    private final FalloConsumoRepository fallos;
    private final ResenaRepository resenas;

    public ServicioAdmin(VentaRepository ventas, EventoRepository eventos, UsuarioRepository usuarios, EventoOutboxRepository outbox,
                         NotificacionRegistroRepository notificaciones, MonitorBroker broker, FalloConsumoRepository fallos, ResenaRepository resenas) {
        this.ventas = ventas; this.eventos = eventos; this.usuarios = usuarios; this.outbox = outbox; this.notificaciones = notificaciones; this.broker = broker; this.fallos = fallos; this.resenas = resenas;
    }

    @Transactional(readOnly = true)
    public Resumen resumen() {
        var hoy = LocalDate.now(ServicioVentas.ZONA);
        var todas = ventas.findAll();
        var periodoHoy = periodo(todas, v -> v.getFecha().toLocalDate().equals(hoy));
        var periodoMes = periodo(todas, v -> v.getFecha().getYear() == hoy.getYear() && v.getFecha().getMonth() == hoy.getMonth());

        Map<Long, Integer> vendidasPorEvento = todas.stream()
            .collect(Collectors.groupingBy(v -> v.getEvento().getId(), Collectors.summingInt(Venta::getCantidad)));
        var proximos = eventos.findAll().stream()
            .filter(e -> !e.getFecha().isBefore(hoy))
            .sorted(Comparator.comparing(com.ticketpass.data.entity.Evento::getFecha))
            .limit(6)
            .map(e -> {
                int vendidas = vendidasPorEvento.getOrDefault(e.getId(), 0);
                return new OcupacionEvento(e.getId(), e.getTitulo(), e.getFecha(), e.getVenue(), vendidas, vendidas + e.getStock(), e.getStock());
            })
            .toList();

        var todos = usuarios.findAll();
        long verificados = todos.stream().filter(Usuario::isEmailVerificado).count();
        long suscriptos = todos.stream().filter(u -> u.isSuscritoNoticias() || u.isSuscritoPromociones() || u.isSuscritoSorteos()).count();
        return new Resumen(periodoHoy, periodoMes, todos.size(), verificados, suscriptos,
            resenas.countByOcultaFalseAndRespuestaIsNull(), resenas.countByReportadaTrue(), proximos);
    }

    private static Periodo periodo(List<Venta> todas, Predicate<Venta> filtro) {
        var elegidas = todas.stream().filter(filtro).toList();
        return new Periodo(elegidas.size(),
            elegidas.stream().mapToLong(Venta::getCantidad).sum(),
            elegidas.stream().map(Venta::getTotal).reduce(BigDecimal.ZERO, BigDecimal::add));
    }

    @Transactional(readOnly = true)
    public Mensajeria mensajeria() {
        var ultimosOutbox = outbox.findTop8ByOrderByIdDesc().stream()
            .map(e -> new EventoOutboxResumen(e.getId(), e.getTipo(), e.getEstado().name(), e.getIntentos(), e.getCreado(), e.getPublicado(), e.getUltimoError()))
            .toList();
        var soap = notificaciones.findTop8ByOrderByIdDesc().stream()
            .map(n -> new NotificacionSoap(n.getCodigo(), n.getDestinatario(), n.getTipo(), n.getAsunto(), n.getFecha()))
            .toList();
        var dlq = broker.dlq();
        // El broker no sabe por que fallo cada mensaje: el motivo lo registro el consumidor, por outboxId y cola
        var conMotivo = dlq.ultimos().stream().map(m -> new MensajeFallido(m.id(), m.tipo(), m.colaOriginal(), m.fecha(), m.contenido(), m.outboxId(), motivo(m))).toList();
        return new Mensajeria(MessagingConfig.TOPICO_EVENTOS, broker.colas(), new Dlq(dlq.mensajes(), conMotivo),
            new Outbox(outbox.countByEstado(EventoOutbox.Estado.PENDIENTE), outbox.countByEstado(EventoOutbox.Estado.PUBLICADO), ultimosOutbox),
            soap);
    }

    private String motivo(MensajeFallido m) {
        if (m.outboxId() == null || m.colaOriginal() == null) return null;
        return fallos.findTopByOutboxIdAndConsumidorOrderByIdDesc(m.outboxId(), m.colaOriginal()).map(f -> f.getError()).orElse(null);
    }

    public Reintento reintentarDlq() { return new Reintento(broker.reintentarDlq()); }

    /** Todos los eventos (tambien los dados de baja), los proximos primero, con sus entradas vendidas. */
    @Transactional(readOnly = true)
    public List<EventoAdmin> eventos() {
        var todas = ventas.findAll();
        // Entradas vigentes: las reintegradas ya no cuentan como vendidas
        Map<Long, Integer> vendidas = todas.stream().filter(v -> v.getEstado() != Venta.Estado.REINTEGRADA)
            .collect(Collectors.groupingBy(v -> v.getEvento().getId(), Collectors.summingInt(Venta::getCantidad)));
        Map<Long, Long> pendientes = todas.stream().filter(v -> v.getEstado() == Venta.Estado.REINTEGRO_PENDIENTE)
            .collect(Collectors.groupingBy(v -> v.getEvento().getId(), Collectors.counting()));
        Map<Long, Long> reintegradas = todas.stream().filter(v -> v.getEstado() == Venta.Estado.REINTEGRADA)
            .collect(Collectors.groupingBy(v -> v.getEvento().getId(), Collectors.counting()));
        Map<Long, Map<Long, Integer>> porSector = todas.stream().filter(v -> v.getEstado() != Venta.Estado.REINTEGRADA && v.getSectorId() != null)
            .collect(Collectors.groupingBy(v -> v.getEvento().getId(), Collectors.groupingBy(Venta::getSectorId, Collectors.summingInt(Venta::getCantidad))));
        return eventos.findAll().stream()
            .sorted(Comparator.comparing(com.ticketpass.data.entity.Evento::getFecha))
            .map(e -> new EventoAdmin(com.ticketpass.dto.EventoResponse.from(e), e.isActivo(), vendidas.getOrDefault(e.getId(), 0),
                pendientes.getOrDefault(e.getId(), 0L).intValue(), reintegradas.getOrDefault(e.getId(), 0L).intValue(), porSector.getOrDefault(e.getId(), Map.of())))
            .toList();
    }
}

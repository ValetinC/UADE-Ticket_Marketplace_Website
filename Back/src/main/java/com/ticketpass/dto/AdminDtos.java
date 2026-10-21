package com.ticketpass.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

/** Respuestas del panel de administracion. */
public final class AdminDtos {
    private AdminDtos() {}

    public record Resumen(Periodo hoy, Periodo mes, long usuarios, long usuariosVerificados, long suscriptos, long resenasSinResponder, long resenasReportadas, List<OcupacionEvento> proximosEventos) {}

    public record Periodo(long compras, long entradas, BigDecimal recaudacion) {}

    /** capacidad = vendidas + stock restante. */
    public record OcupacionEvento(Long id, String titulo, LocalDate fecha, String venue, int vendidas, int capacidad, int stock) {}

    public record Mensajeria(String topico, List<Cola> colas, Dlq dlq, Outbox outbox, List<NotificacionSoap> notificacionesSoap) {}

    /** Una suscripcion durable del topico: pendientes = mensajes que todavia no consumio. */
    public record Cola(String nombre, String descripcion, long pendientes, long recibidos, long consumidos, int consumidores) {}

    public record Dlq(long mensajes, List<MensajeFallido> ultimos) {}

    /** motivo: el ultimo error que registro el consumidor para ese evento (por ejemplo, el rechazo del servidor de correo). */
    public record MensajeFallido(long id, String tipo, String colaOriginal, LocalDateTime fecha, String contenido, Long outboxId, String motivo) {}

    public record Outbox(long pendientes, long publicados, List<EventoOutboxResumen> ultimos) {}

    public record EventoOutboxResumen(Long id, String tipo, String estado, int intentos, LocalDateTime creado, LocalDateTime publicado, String ultimoError) {}

    public record NotificacionSoap(String codigo, String destinatario, String tipo, String asunto, LocalDateTime fecha) {}

    public record Reintento(int reintentados) {}

    /** Evento visto desde el panel: incluye los dados de baja y cuantas entradas se vendieron. */
    /** vendidasPorSector: entradas vigentes de cada tipo de entrada (por id), para el formulario de edicion. */
    public record EventoAdmin(EventoResponse evento, boolean activo, int vendidas, int reintegrosPendientes, int reintegradas, java.util.Map<Long, Integer> vendidasPorSector) {}
}

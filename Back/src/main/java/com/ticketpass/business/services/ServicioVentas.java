package com.ticketpass.business.services;

import com.ticketpass.business.ReglaNegocioException;
import com.ticketpass.business.pricing.CalculadoraPrecio;
import com.ticketpass.data.entity.Venta;
import com.ticketpass.data.repository.EventoRepository;
import com.ticketpass.data.repository.UsuarioRepository;
import com.ticketpass.data.repository.VentaRepository;
import com.ticketpass.dto.CompraRequest;
import com.ticketpass.messaging.EventPublisher;
import com.ticketpass.messaging.eventos.CompraRealizada;
import com.ticketpass.messaging.eventos.PagoAprobado;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

@Service
public class ServicioVentas implements IGestorVentas {
    static final ZoneId ZONA = ZoneId.of("America/Argentina/Buenos_Aires");
    private final VentaRepository ventas; private final EventoRepository eventos; private final UsuarioRepository usuarios; private final IGestorPagos pagos; private final EventPublisher publisher; private final CalculadoraPrecio precios;
    public ServicioVentas(VentaRepository ventas, EventoRepository eventos, UsuarioRepository usuarios, IGestorPagos pagos, EventPublisher publisher, CalculadoraPrecio precios) { this.ventas=ventas; this.eventos=eventos; this.usuarios=usuarios; this.pagos=pagos; this.publisher=publisher; this.precios=precios; }
    @Transactional
    public Venta comprar(String email, CompraRequest request) {

        var usuario = usuarios.findByEmail(email).orElseThrow(); var evento = eventos.findByIdForUpdate(request.eventoId()).orElseThrow();

        if (!evento.admiteVentas())
            throw new ReglaNegocioException(HttpStatus.CONFLICT, "evento-no-disponible", "Evento no disponible",
                switch (evento.getSituacion()) {
                    case SUSPENDIDO -> "El evento " + evento.getTitulo() + " está suspendido: la venta se reabre cuando tenga fecha nueva.";
                    case CANCELADO -> "El evento " + evento.getTitulo() + " fue cancelado.";
                    default -> "El evento " + evento.getTitulo() + " ya no está a la venta.";
                });
        if (evento.getFecha().isBefore(LocalDate.now(ZONA)))
            throw new ReglaNegocioException(HttpStatus.CONFLICT, "evento-finalizado", "Evento finalizado",
                "El evento " + evento.getTitulo() + " ya se realizó el " + evento.getFecha() + "; no se pueden comprar entradas.");

        var sector = evento.sector(request.sector()).orElseThrow(() -> new ReglaNegocioException(HttpStatus.CONFLICT, "sector-inexistente",
            "Tipo de entrada no disponible", "El tipo de entrada elegido ya no existe para " + evento.getTitulo() + ". Actualizá la página."));
        List<String> asientos = request.asientos() == null ? List.of() : request.asientos();
        if (sector.isNumerado()) {
            Set<String> mapa = Set.copyOf(MapaAsientos.generar(sector));
            if (asientos.size() != request.cantidad() || new HashSet<>(asientos).size() != asientos.size())
                throw new IllegalArgumentException("Elegí un asiento distinto para cada entrada.");
            if (asientos.stream().anyMatch(asiento -> !mapa.contains(asiento)))
                throw new IllegalArgumentException("Los asientos elegidos no pertenecen al sector seleccionado.");
            Set<String> ocupados = ventas.findByEventoId(evento.getId()).stream()
                .filter(venta -> venta.getEstado() != Venta.Estado.REINTEGRADA)
                .flatMap(venta -> venta.getAsientos().stream())
                .collect(java.util.stream.Collectors.toSet());
            if (asientos.stream().anyMatch(ocupados::contains))
                throw new ReglaNegocioException(HttpStatus.CONFLICT, "asiento-no-disponible", "Asiento no disponible",
                    "Uno o más asientos fueron ocupados. Actualizá el mapa y elegí otros.");
        } else if (!asientos.isEmpty()) {
            throw new IllegalArgumentException(sector.getNombre() + " se vende sin asientos numerados.");
        }

        if (sector.getDisponibles() < request.cantidad())
            throw new ReglaNegocioException(HttpStatus.CONFLICT, "sin-stock", "Sin entradas suficientes",
                sector.getDisponibles() == 0 ? sector.getNombre() + " está agotado." : "De " + sector.getNombre() + " quedan " + sector.getDisponibles() + " entradas.");

        // El precio se calcula en el servidor segun el tipo de entrada; el cliente solo indica que quiere comprar.
        var precio = precios.calcular(sector.getPrecio(), request.cantidad()); var total = precio.total();
        var referencia = pagos.procesar(request.metodoPago(), total);
        sector.setDisponibles(sector.getDisponibles() - request.cantidad());
        evento.recalcularResumen();
        var nueva = new Venta(usuario, evento, sector.getNombre(), request.cantidad(), precio.precioUnitario(), precio.cargoServicio(), total, request.metodoPago(), referencia, asientos);
        nueva.setSectorId(sector.getId());
        var venta = ventas.save(nueva);

        // La notificacion ya no se envia aca: se publican eventos y los consumidores reaccionan de forma asincronica.
        publisher.publicar(new PagoAprobado(venta.getId(), request.metodoPago(), referencia, total));
        publisher.publicar(new CompraRealizada(venta.getId(), usuario.getId(), email, evento.getId(), evento.getTitulo(), sector.getNombre(), request.cantidad(), total, referencia));
        return venta;
    }
    public List<Venta> delUsuario(String email) { return ventas.findByUsuarioEmailOrderByFechaDesc(email); }
}

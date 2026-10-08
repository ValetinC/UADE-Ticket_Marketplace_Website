package com.ticketpass.business.services;

import com.ticketpass.business.ReglaNegocioException;
import com.ticketpass.business.pricing.CalculadoraPrecio;
import com.ticketpass.business.pricing.Sector;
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
import java.util.List;

@Service
public class ServicioVentas {
    static final ZoneId ZONA = ZoneId.of("America/Argentina/Buenos_Aires");
    private final VentaRepository ventas; private final EventoRepository eventos; private final UsuarioRepository usuarios; private final ServicioPagos pagos; private final EventPublisher publisher; private final CalculadoraPrecio precios;
    public ServicioVentas(VentaRepository ventas, EventoRepository eventos, UsuarioRepository usuarios, ServicioPagos pagos, EventPublisher publisher, CalculadoraPrecio precios) { this.ventas=ventas; this.eventos=eventos; this.usuarios=usuarios; this.pagos=pagos; this.publisher=publisher; this.precios=precios; }
    @Transactional
    public Venta comprar(String email, CompraRequest request) {

        var usuario = usuarios.findByEmail(email).orElseThrow(); var evento = eventos.findById(request.eventoId()).orElseThrow();

        if (evento.getFecha().isBefore(LocalDate.now(ZONA)))
            throw new ReglaNegocioException(HttpStatus.CONFLICT, "evento-finalizado", "Evento finalizado",
                "El evento " + evento.getTitulo() + " ya se realizó el " + evento.getFecha() + "; no se pueden comprar entradas.");

        if (evento.getStock() < request.cantidad()) throw new IllegalArgumentException("Stock insuficiente");

        // El precio se calcula en el servidor segun el sector elegido; el cliente solo indica que quiere comprar.
        var sector = Sector.desdeId(request.sector()); var precio = precios.calcular(evento.getPrecio(), sector, request.cantidad()); var total = precio.total();
        var referencia = pagos.procesar(request.metodoPago(), total);
        evento.setStock(evento.getStock() - request.cantidad()); var venta = ventas.save(new Venta(usuario, evento, sector.getNombre(), request.cantidad(), precio.precioUnitario(), precio.cargoServicio(), total, request.metodoPago(), referencia));

        // La notificacion ya no se envia aca: se publican eventos y los consumidores reaccionan de forma asincronica.
        publisher.publicar(new PagoAprobado(venta.getId(), request.metodoPago(), referencia, total));
        publisher.publicar(new CompraRealizada(venta.getId(), usuario.getId(), email, evento.getId(), evento.getTitulo(), sector.getNombre(), request.cantidad(), total, referencia));
        return venta;
    }
    public List<Venta> delUsuario(String email) { return ventas.findByUsuarioEmailOrderByFechaDesc(email); }
}

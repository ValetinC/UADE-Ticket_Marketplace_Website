package com.ticketpass.business.services;

import com.ticketpass.business.ReglaNegocioException;
import com.ticketpass.data.entity.Evento;
import com.ticketpass.data.entity.Venta;
import com.ticketpass.data.repository.VentaRepository;
import com.ticketpass.messaging.EventPublisher;
import com.ticketpass.messaging.MessagingConfig;
import com.ticketpass.messaging.eventos.ReintegroRealizado;
import com.ticketpass.messaging.eventos.ReintegroSolicitado;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Devoluciones de compras: se piden (sincronico, 202) y se procesan desde la cola de reintegros (asincronico). */
@Service
public class ServicioReintegros {
    private static final Logger log = LoggerFactory.getLogger(ServicioReintegros.class);
    private final VentaRepository ventas;
    private final ServicioPagos pagos;
    private final EventPublisher publisher;
    private final ServicioSectores sectores;

    public ServicioReintegros(VentaRepository ventas, ServicioPagos pagos, EventPublisher publisher, ServicioSectores sectores) {
        this.ventas = ventas; this.pagos = pagos; this.publisher = publisher; this.sectores = sectores;
    }

    /** Marca la compra como "reintegro pendiente" y deja el pedido en la cola (misma transaccion, via outbox). */
    @Transactional(propagation = org.springframework.transaction.annotation.Propagation.MANDATORY)
    public void encolar(Venta venta, String motivo) {
        if (venta.getEstado() != Venta.Estado.CONFIRMADA) return;
        venta.pedirReintegro();
        publisher.encolar(new ReintegroSolicitado(venta.getId(), venta.getUsuario().getEmail(), venta.getTotal(), venta.getMetodoPago(), motivo),
            MessagingConfig.COLA_REINTEGROS);
    }

    /** El comprador pide la devolucion de una compra de un evento suspendido o reprogramado. */
    @Transactional
    public Venta solicitar(String email, Long ventaId) {
        var venta = ventas.findById(ventaId).filter(v -> v.getUsuario().getEmail().equals(email))
            .orElseThrow(() -> new ReglaNegocioException(HttpStatus.NOT_FOUND, "compra-no-encontrada", "Compra no encontrada", "No existe la compra #" + ventaId + " en tu cuenta."));
        var situacion = venta.getEvento().getSituacion();
        if (situacion != Evento.Situacion.SUSPENDIDO && situacion != Evento.Situacion.REPROGRAMADO)
            throw new ReglaNegocioException(HttpStatus.CONFLICT, "reintegro-no-disponible", "Reintegro no disponible",
                "Las entradas se devuelven solo si el evento se suspende o se reprograma. Si se cancela, el reintegro es automático.");
        if (venta.getEstado() != Venta.Estado.CONFIRMADA)
            throw new ReglaNegocioException(HttpStatus.CONFLICT, "reintegro-ya-pedido", "Reintegro ya pedido",
                "Esta compra ya tiene un reintegro " + (venta.getEstado() == Venta.Estado.REINTEGRADA ? "realizado." : "en proceso."));
        encolar(venta, "Pedido por el comprador");
        return venta;
    }

    /**
     * Procesa un pedido de la cola. Idempotente: si el mensaje llega dos veces (reintento del broker), la segunda
     * vez la compra ya figura como reintegrada y no se devuelve dos veces el dinero.
     */
    @Transactional
    public void procesar(Long ventaId) {
        var venta = ventas.findById(ventaId).orElse(null);
        if (venta == null) { log.error("Reintegro de una compra inexistente (#{}); se descarta", ventaId); return; }
        if (venta.getEstado() == Venta.Estado.REINTEGRADA) { log.info("La compra #{} ya estaba reintegrada; mensaje duplicado ignorado", ventaId); return; }
        // El id de la compra viaja como clave de idempotencia hacia el proveedor (en un proveedor real evita doble devolucion)
        String referencia = pagos.reintegrar(venta.getMetodoPago(), venta.getReferenciaPago(), venta.getTotal());
        venta.marcarReintegrada(referencia);
        // Si el evento sigue en pie (suspendido o reprogramado), esas entradas vuelven a estar a la venta
        var evento = venta.getEvento();
        if (evento.getSituacion() != Evento.Situacion.CANCELADO) sectores.devolverCupo(venta);
        publisher.publicar(new ReintegroRealizado(venta.getId(), venta.getUsuario().getEmail(), venta.getUsuario().getNombre(),
            venta.getEvento().getTitulo(), venta.getTotal(), venta.getMetodoPago(), referencia));
        log.info("Compra #{} reintegrada ({})", ventaId, referencia);
    }
}

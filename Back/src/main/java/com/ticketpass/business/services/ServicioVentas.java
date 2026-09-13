package com.ticketpass.business.services;

import com.ticketpass.data.entity.Venta;
import com.ticketpass.data.repository.EventoRepository;
import com.ticketpass.data.repository.UsuarioRepository;
import com.ticketpass.data.repository.VentaRepository;
import com.ticketpass.dto.CompraRequest;
import com.ticketpass.business.factory.NotificationFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.math.BigDecimal;
import java.util.List;

@Service
public class ServicioVentas {
    private final VentaRepository ventas; private final EventoRepository eventos; private final UsuarioRepository usuarios; private final ServicioPagos pagos; private final NotificationFactory notifications;
    public ServicioVentas(VentaRepository ventas, EventoRepository eventos, UsuarioRepository usuarios, ServicioPagos pagos, NotificationFactory notifications) { this.ventas=ventas; this.eventos=eventos; this.usuarios=usuarios; this.pagos=pagos; this.notifications=notifications; }
    @Transactional
    public Venta comprar(String email, CompraRequest request) {

        var usuario = usuarios.findByEmail(email).orElseThrow(); var evento = eventos.findById(request.eventoId()).orElseThrow();

        if (evento.getStock() < request.cantidad()) throw new IllegalArgumentException("Stock insuficiente");

        var total = evento.getPrecio().multiply(BigDecimal.valueOf(request.cantidad())); var referencia = pagos.procesar(request.metodoPago(), total);
        evento.setStock(evento.getStock() - request.cantidad()); var venta = ventas.save(new Venta(usuario, evento, request.cantidad(), total, request.metodoPago(), referencia));
        
        notifications.crear("email").enviar(email, "Compra confirmada: " + referencia); return venta;
    }
    public List<Venta> delUsuario(String email) { return ventas.findByUsuarioEmailOrderByFechaDesc(email); }
}

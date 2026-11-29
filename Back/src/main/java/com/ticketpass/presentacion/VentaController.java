package com.ticketpass.presentacion;

import com.ticketpass.business.services.ServicioVentas;
import com.ticketpass.business.services.IGestorVentas;
import com.ticketpass.business.services.IGestorReintegros;
import com.ticketpass.dto.CompraRequest;
import com.ticketpass.dto.VentaResponse;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/ventas")
public class VentaController {
    private final IGestorVentas ventas;
    private final IGestorReintegros reintegros;
    public VentaController(IGestorVentas ventas, IGestorReintegros reintegros) { this.ventas = ventas; this.reintegros = reintegros; }
    @PostMapping public VentaResponse comprar(Authentication auth, @Valid @RequestBody CompraRequest request) { return VentaResponse.from(ventas.comprar(auth.getName(), request)); }
    /** Pedido de reintegro de una compra (evento suspendido o reprogramado). 202: se procesa desde la cola. */
    @PostMapping("/{id}/reintegro")
    public org.springframework.http.ResponseEntity<VentaResponse> pedirReintegro(Authentication auth, @PathVariable Long id) {
        return org.springframework.http.ResponseEntity.accepted().body(VentaResponse.from(reintegros.solicitar(auth.getName(), id)));
    }
    @GetMapping("/mis-compras") public List<VentaResponse> misCompras(Authentication auth) { return ventas.delUsuario(auth.getName()).stream().map(VentaResponse::from).toList(); }
}

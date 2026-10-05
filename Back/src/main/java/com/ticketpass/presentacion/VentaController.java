package com.ticketpass.presentacion;

import com.ticketpass.business.services.ServicioVentas;
import com.ticketpass.dto.CompraRequest;
import com.ticketpass.dto.VentaResponse;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/ventas")
public class VentaController {
    private final ServicioVentas ventas;
    public VentaController(ServicioVentas ventas) { this.ventas = ventas; }
    @PostMapping public VentaResponse comprar(Authentication auth, @Valid @RequestBody CompraRequest request) { return VentaResponse.from(ventas.comprar(auth.getName(), request)); }
    @GetMapping("/mis-compras") public List<VentaResponse> misCompras(Authentication auth) { return ventas.delUsuario(auth.getName()).stream().map(VentaResponse::from).toList(); }
}

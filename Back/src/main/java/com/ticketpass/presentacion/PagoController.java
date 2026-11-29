package com.ticketpass.presentacion;

import com.ticketpass.business.services.ServicioPagos;
import com.ticketpass.business.services.IGestorPagos;
import java.math.BigDecimal;
import java.util.Map;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/pagos")
public class PagoController {
    private final IGestorPagos pagos;
    public PagoController(IGestorPagos pagos) { this.pagos = pagos; }
    @PostMapping("/previsualizar")
    public Map<String, String> previsualizar(Authentication auth, @RequestParam String metodo, @RequestParam BigDecimal importe) { return Map.of("usuario", auth.getName(), "referencia", pagos.procesar(metodo, importe)); }
}

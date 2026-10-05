package com.ticketpass.presentacion;

import com.ticketpass.data.repository.EventoRepository;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/admin")
public class AdminController {
    private final EventoRepository eventos;
    public AdminController(EventoRepository eventos) { this.eventos = eventos; }
    @PreAuthorize("hasRole('ADMIN')")
    @DeleteMapping("/eventos/{id}")
    public void eliminarEvento(@PathVariable Long id) { eventos.deleteById(id); }
}

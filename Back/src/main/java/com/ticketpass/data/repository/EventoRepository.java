package com.ticketpass.data.repository;

import com.ticketpass.data.entity.Evento;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface EventoRepository extends JpaRepository<Evento, Long> {
    List<Evento> findByCategoriaIgnoreCase(String categoria);
    boolean existsByTitulo(String titulo);
}

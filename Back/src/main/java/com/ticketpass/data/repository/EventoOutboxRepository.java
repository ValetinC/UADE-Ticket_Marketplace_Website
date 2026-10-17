package com.ticketpass.data.repository;

import com.ticketpass.data.entity.EventoOutbox;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface EventoOutboxRepository extends JpaRepository<EventoOutbox, Long> {
    List<EventoOutbox> findTop50ByEstadoOrderByIdAsc(EventoOutbox.Estado estado);
    long countByEstado(EventoOutbox.Estado estado);
    List<EventoOutbox> findTop8ByOrderByIdDesc();
}

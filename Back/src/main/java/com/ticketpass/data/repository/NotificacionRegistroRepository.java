package com.ticketpass.data.repository;

import com.ticketpass.data.entity.NotificacionRegistro;
import org.springframework.data.jpa.repository.JpaRepository;

public interface NotificacionRegistroRepository extends JpaRepository<NotificacionRegistro, Long> {
    java.util.List<NotificacionRegistro> findTop8ByOrderByIdDesc();
}

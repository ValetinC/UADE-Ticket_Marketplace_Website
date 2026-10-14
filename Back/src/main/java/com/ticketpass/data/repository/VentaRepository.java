package com.ticketpass.data.repository;

import com.ticketpass.data.entity.Venta;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface VentaRepository extends JpaRepository<Venta, Long> {
    List<Venta> findByUsuarioEmailOrderByFechaDesc(String email);
    List<Venta> findByEventoId(Long eventoId);
}

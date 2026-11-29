package com.ticketpass.data.repository;

import com.ticketpass.data.entity.Resena;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ResenaRepository extends JpaRepository<Resena, Long> {
    List<Resena> findByOcultaFalseOrderByFechaDescIdDesc();
    List<Resena> findByEventoIdAndOcultaFalseOrderByFechaDescIdDesc(Long eventoId);
    List<Resena> findAllByOrderByFechaDescIdDesc();
    List<Resena> findByEventoId(Long eventoId);
    boolean existsByUsuarioIdAndEventoId(Long usuarioId, Long eventoId);
    long countByReportadaTrue();
    long countByOcultaFalseAndRespuestaIsNull();
}

package com.ticketpass.data.repository;

import com.ticketpass.data.entity.Evento;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
import java.util.Optional;

public interface EventoRepository extends JpaRepository<Evento, Long> {
    List<Evento> findByCategoriaIgnoreCase(String categoria);
    List<Evento> findByActivoTrue();
    List<Evento> findByCategoriaIgnoreCaseAndActivoTrue(String categoria);
    Optional<Evento> findBySemilla(String semilla);
    boolean existsByTitulo(String titulo);
    Optional<Evento> findByTitulo(String titulo);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select e from Evento e where e.id = :id")
    Optional<Evento> findByIdForUpdate(@Param("id") Long id);
}

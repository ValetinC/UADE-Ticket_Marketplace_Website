package com.ticketpass.data.repository;

import com.ticketpass.data.entity.EnvioManual;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.transaction.annotation.Transactional;

public interface EnvioManualRepository extends JpaRepository<EnvioManual, Long> {
    List<EnvioManual> findTop20ByOrderByFechaDesc();

    /** Un correo mas que salio. Update atomico: varios consumidores pueden sumar a la vez. */
    @Modifying @Transactional
    @Query("update EnvioManual e set e.enviados = e.enviados + 1 where e.id = :id")
    void sumarEnviado(Long id);
}

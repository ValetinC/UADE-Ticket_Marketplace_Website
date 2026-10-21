package com.ticketpass.data.repository;

import com.ticketpass.data.entity.Notificacion;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

public interface NotificacionRepository extends JpaRepository<Notificacion, Long> {
    List<Notificacion> findTop30ByUsuarioIdOrderByFechaDescIdDesc(Long usuarioId);
    long countByUsuarioIdAndLeidaFalse(Long usuarioId);
    boolean existsByClave(String clave);

    @Modifying
    @Query("update Notificacion n set n.leida = true where n.usuarioId = :usuarioId and n.leida = false")
    int marcarTodasLeidas(Long usuarioId);
}

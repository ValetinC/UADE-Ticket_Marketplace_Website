package com.ticketpass.data.repository;

import com.ticketpass.data.entity.FalloConsumo;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface FalloConsumoRepository extends JpaRepository<FalloConsumo, Long> {
    Optional<FalloConsumo> findTopByOutboxIdAndConsumidorOrderByIdDesc(Long outboxId, String consumidor);
}

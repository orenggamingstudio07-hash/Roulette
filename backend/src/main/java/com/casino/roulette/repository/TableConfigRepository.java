package com.casino.roulette.repository;

import com.casino.roulette.domain.TableConfig;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

import java.util.Optional;

public interface TableConfigRepository extends JpaRepository<TableConfig, Long> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT tc FROM TableConfig tc WHERE tc.id = 1")
    Optional<TableConfig> findSingletonForUpdate();
}

package com.casino.roulette.repository;

import com.casino.roulette.domain.BetRecord;
import org.springframework.data.jpa.repository.JpaRepository;

public interface BetRecordRepository extends JpaRepository<BetRecord, Long> {
}

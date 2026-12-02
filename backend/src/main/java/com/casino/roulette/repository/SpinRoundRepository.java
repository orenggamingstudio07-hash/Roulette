package com.casino.roulette.repository;

import com.casino.roulette.domain.SpinRound;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.math.BigDecimal;
import java.util.List;

public interface SpinRoundRepository extends JpaRepository<SpinRound, Long> {

    List<SpinRound> findAllByOrderByRoundNumberDesc(Pageable pageable);

    @Query("SELECT COALESCE(MAX(r.roundNumber), 0) FROM SpinRound r")
    long findMaxRoundNumber();

    @Query("SELECT COALESCE(SUM(r.totalBetAmount), 0) FROM SpinRound r")
    BigDecimal sumTotalBetAmount();

    @Query("SELECT COALESCE(SUM(r.totalPayoutAmount), 0) FROM SpinRound r")
    BigDecimal sumTotalPayoutAmount();

    @Query("SELECT COALESCE(SUM(r.netHouseProfit), 0) FROM SpinRound r")
    BigDecimal sumNetHouseProfit();
}

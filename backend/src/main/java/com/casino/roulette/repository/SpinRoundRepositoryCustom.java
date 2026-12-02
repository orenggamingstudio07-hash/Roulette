package com.casino.roulette.repository;

import java.math.BigDecimal;

public interface SpinRoundRepositoryCustom {

    long findMaxRoundNumber();

    BigDecimal sumTotalBetAmount();

    BigDecimal sumTotalPayoutAmount();

    BigDecimal sumNetHouseProfit();
}

package com.casino.roulette.domain;

import java.math.BigDecimal;

public enum HouseProfitMode {
    STANDARD_FAIR(new BigDecimal("5.26"), "Standard Fair (5.26% Theoretical American Edge)"),
    GENEROUS_PROMO(new BigDecimal("2.00"), "Generous Promo (2.00% Target House Margin)"),
    BALANCED(new BigDecimal("8.00"), "Balanced (8.00% Target House Margin)"),
    PROFIT_GUARD(new BigDecimal("15.00"), "Profit Guard (15.00% Target House Margin)"),
    AGGRESSIVE_PROFIT(new BigDecimal("25.00"), "Aggressive Profit (25.00% Target House Margin)"),
    CUSTOM(new BigDecimal("10.00"), "Custom Target House Margin %");

    private final BigDecimal defaultTargetProfitPercent;
    private final String description;

    HouseProfitMode(BigDecimal defaultTargetProfitPercent, String description) {
        this.defaultTargetProfitPercent = defaultTargetProfitPercent;
        this.description = description;
    }

    public BigDecimal getDefaultTargetProfitPercent() {
        return defaultTargetProfitPercent;
    }

    public String getDescription() {
        return description;
    }
}

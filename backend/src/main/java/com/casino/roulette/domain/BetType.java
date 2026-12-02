package com.casino.roulette.domain;

public enum BetType {
    STRAIGHT(35, 1),
    SPLIT(17, 2),
    STREET(11, 3),
    CORNER(8, 4),
    TOP_LINE(6, 5),
    SIX_LINE(5, 6),
    COLUMN(2, 12),
    DOZEN(2, 12),
    RED(1, 18),
    BLACK(1, 18),
    EVEN(1, 18),
    ODD(1, 18),
    LOW(1, 18),
    HIGH(1, 18);

    private final int payoutMultiplier;
    private final int expectedNumberCount;

    BetType(int payoutMultiplier, int expectedNumberCount) {
        this.payoutMultiplier = payoutMultiplier;
        this.expectedNumberCount = expectedNumberCount;
    }

    /**
     * Net profit multiplier (e.g. 35 means 35:1 profit, so total return on win = stake * (35 + 1)).
     */
    public int getPayoutMultiplier() {
        return payoutMultiplier;
    }

    public int getExpectedNumberCount() {
        return expectedNumberCount;
    }

    public boolean isInsideBet() {
        return switch (this) {
            case STRAIGHT, SPLIT, STREET, CORNER, TOP_LINE, SIX_LINE -> true;
            default -> false;
        };
    }
}

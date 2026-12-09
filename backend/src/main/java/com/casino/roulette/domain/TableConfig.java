package com.casino.roulette.domain;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.math.BigDecimal;
import java.time.Instant;

@Document(collection = "table_config")
public class TableConfig {

    public static final String SINGLETON_ID = "1";

    @Id
    private String id = SINGLETON_ID;

    private String tableName = "Monte Carlo VIP American Roulette";

    private BigDecimal minBet = new BigDecimal("1.00");

    private BigDecimal maxBet = new BigDecimal("5000.00");

    private BigDecimal maxStraightBet = new BigDecimal("500.00");

    private boolean tableOpen = true;

    private boolean provablyFairEnabled = true;

    private String currentServerSeed;

    private String currentServerSeedHash;

    private long nextNonce = 1L;

    private Instant updatedAt = Instant.now();

    private Instant bettingStartedAt = Instant.now();

    private Instant spinStartedAt;

    private long activeRoundNumber = 16L;

    private String lastSpinRoundId;

    private boolean houseProfitControlEnabled = false;

    private HouseProfitMode houseProfitMode = HouseProfitMode.STANDARD_FAIR;

    private BigDecimal targetHouseProfitPercent = new BigDecimal("5.26");

    private BigDecimal maxSpinPayoutLimit = BigDecimal.ZERO;

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public String getTableName() { return tableName; }
    public void setTableName(String tableName) { this.tableName = tableName; }
    public BigDecimal getMinBet() { return minBet; }
    public void setMinBet(BigDecimal minBet) { this.minBet = minBet; }
    public BigDecimal getMaxBet() { return maxBet; }
    public void setMaxBet(BigDecimal maxBet) { this.maxBet = maxBet; }
    public BigDecimal getMaxStraightBet() { return maxStraightBet; }
    public void setMaxStraightBet(BigDecimal maxStraightBet) { this.maxStraightBet = maxStraightBet; }
    public boolean isTableOpen() { return tableOpen; }
    public void setTableOpen(boolean tableOpen) { this.tableOpen = tableOpen; }
    public boolean isProvablyFairEnabled() { return provablyFairEnabled; }
    public void setProvablyFairEnabled(boolean provablyFairEnabled) { this.provablyFairEnabled = provablyFairEnabled; }
    public String getCurrentServerSeed() { return currentServerSeed; }
    public void setCurrentServerSeed(String currentServerSeed) { this.currentServerSeed = currentServerSeed; }
    public String getCurrentServerSeedHash() { return currentServerSeedHash; }
    public void setCurrentServerSeedHash(String currentServerSeedHash) { this.currentServerSeedHash = currentServerSeedHash; }
    public long getNextNonce() { return nextNonce; }
    public void setNextNonce(long nextNonce) { this.nextNonce = nextNonce; }
    public Instant getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }
    public Instant getBettingStartedAt() { return bettingStartedAt; }
    public void setBettingStartedAt(Instant bettingStartedAt) { this.bettingStartedAt = bettingStartedAt; }
    public Instant getSpinStartedAt() { return spinStartedAt; }
    public void setSpinStartedAt(Instant spinStartedAt) { this.spinStartedAt = spinStartedAt; }
    public long getActiveRoundNumber() { return activeRoundNumber; }
    public void setActiveRoundNumber(long activeRoundNumber) { this.activeRoundNumber = activeRoundNumber; }
    public String getLastSpinRoundId() { return lastSpinRoundId; }
    public void setLastSpinRoundId(String lastSpinRoundId) { this.lastSpinRoundId = lastSpinRoundId; }
    public boolean isHouseProfitControlEnabled() { return houseProfitControlEnabled; }
    public void setHouseProfitControlEnabled(boolean houseProfitControlEnabled) { this.houseProfitControlEnabled = houseProfitControlEnabled; }
    public HouseProfitMode getHouseProfitMode() { return houseProfitMode; }
    public void setHouseProfitMode(HouseProfitMode houseProfitMode) { this.houseProfitMode = houseProfitMode; }
    public BigDecimal getTargetHouseProfitPercent() { return targetHouseProfitPercent; }
    public void setTargetHouseProfitPercent(BigDecimal targetHouseProfitPercent) { this.targetHouseProfitPercent = targetHouseProfitPercent; }
    public BigDecimal getMaxSpinPayoutLimit() { return maxSpinPayoutLimit; }
    public void setMaxSpinPayoutLimit(BigDecimal maxSpinPayoutLimit) { this.maxSpinPayoutLimit = maxSpinPayoutLimit; }
}

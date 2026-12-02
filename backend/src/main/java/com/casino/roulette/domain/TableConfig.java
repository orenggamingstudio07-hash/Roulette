package com.casino.roulette.domain;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(name = "table_config")
public class TableConfig {

    @Id
    private Long id = 1L;

    @Column(nullable = false, length = 100)
    private String tableName = "Monte Carlo VIP American Roulette";

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal minBet = new BigDecimal("1.00");

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal maxBet = new BigDecimal("5000.00");

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal maxStraightBet = new BigDecimal("500.00");

    @Column(nullable = false)
    private boolean tableOpen = true;

    @Column(nullable = false)
    private boolean provablyFairEnabled = true;

    @Column(nullable = false, length = 128)
    private String currentServerSeed;

    @Column(nullable = false, length = 128)
    private String currentServerSeedHash;

    @Column(nullable = false)
    private long nextNonce = 1L;

    @Column(nullable = false)
    private Instant updatedAt = Instant.now();

    @Column(nullable = false)
    private Instant bettingStartedAt = Instant.now();

    private Instant spinStartedAt;

    @Column(nullable = false)
    private long activeRoundNumber = 16L;

    private Long lastSpinRoundId;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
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
    public Long getLastSpinRoundId() { return lastSpinRoundId; }
    public void setLastSpinRoundId(Long lastSpinRoundId) { this.lastSpinRoundId = lastSpinRoundId; }
}

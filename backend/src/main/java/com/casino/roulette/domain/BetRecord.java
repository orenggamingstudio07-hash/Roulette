package com.casino.roulette.domain;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

public class BetRecord {

    private String id = UUID.randomUUID().toString();

    private BetType betType;

    private String numbersCsv;

    private BigDecimal stake;

    private BigDecimal payout;

    private boolean won;

    private String playerUsername;

    private String sessionId;

    private Instant createdAt = Instant.now();

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public BetType getBetType() { return betType; }
    public void setBetType(BetType betType) { this.betType = betType; }
    public String getNumbersCsv() { return numbersCsv; }
    public void setNumbersCsv(String numbersCsv) { this.numbersCsv = numbersCsv; }
    public BigDecimal getStake() { return stake; }
    public void setStake(BigDecimal stake) { this.stake = stake; }
    public BigDecimal getPayout() { return payout; }
    public void setPayout(BigDecimal payout) { this.payout = payout; }
    public boolean isWon() { return won; }
    public void setWon(boolean won) { this.won = won; }
    public String getPlayerUsername() { return playerUsername; }
    public void setPlayerUsername(String playerUsername) { this.playerUsername = playerUsername; }
    public String getSessionId() { return sessionId; }
    public void setSessionId(String sessionId) { this.sessionId = sessionId; }
    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
}

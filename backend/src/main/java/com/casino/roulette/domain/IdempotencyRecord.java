package com.casino.roulette.domain;

import com.casino.roulette.dto.GameDtos.SpinResponse;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.math.BigDecimal;
import java.time.Instant;

@Document(collection = "idempotency_records")
public class IdempotencyRecord {

    @Id
    private String id;

    private long roundNumber;

    private String roundId;

    private String betTranId;

    private String winTranId;

    private String sessionId;

    private String serverSeed;

    private String serverSeedHash;

    private long nonce;

    private int wheelIndex;

    private boolean betSettled;

    private BigDecimal betSettledBalance;

    private SpinResponse completedResponse;

    @Indexed(expireAfter = "24h")
    private Instant createdAt = Instant.now();

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public long getRoundNumber() { return roundNumber; }
    public void setRoundNumber(long roundNumber) { this.roundNumber = roundNumber; }
    public String getRoundId() { return roundId; }
    public void setRoundId(String roundId) { this.roundId = roundId; }
    public String getBetTranId() { return betTranId; }
    public void setBetTranId(String betTranId) { this.betTranId = betTranId; }
    public String getWinTranId() { return winTranId; }
    public void setWinTranId(String winTranId) { this.winTranId = winTranId; }
    public String getSessionId() { return sessionId; }
    public void setSessionId(String sessionId) { this.sessionId = sessionId; }
    public String getServerSeed() { return serverSeed; }
    public void setServerSeed(String serverSeed) { this.serverSeed = serverSeed; }
    public String getServerSeedHash() { return serverSeedHash; }
    public void setServerSeedHash(String serverSeedHash) { this.serverSeedHash = serverSeedHash; }
    public long getNonce() { return nonce; }
    public void setNonce(long nonce) { this.nonce = nonce; }
    public int getWheelIndex() { return wheelIndex; }
    public void setWheelIndex(int wheelIndex) { this.wheelIndex = wheelIndex; }
    public boolean isBetSettled() { return betSettled; }
    public void setBetSettled(boolean betSettled) { this.betSettled = betSettled; }
    public BigDecimal getBetSettledBalance() { return betSettledBalance; }
    public void setBetSettledBalance(BigDecimal betSettledBalance) { this.betSettledBalance = betSettledBalance; }
    public SpinResponse getCompletedResponse() { return completedResponse; }
    public void setCompletedResponse(SpinResponse completedResponse) { this.completedResponse = completedResponse; }
    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
}

package com.casino.roulette.domain;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Document(collection = "round_entries")
public class RoundEntry {

    @Id
    private String id = UUID.randomUUID().toString();

    @Indexed
    private long roundNumber;

    @Indexed
    private String playerId;

    @Indexed
    private String playerUsername;

    private String displayName;

    @Indexed
    private String sessionId;

    @Indexed(unique = true, sparse = true)
    private String idempotencyKey;

    private boolean operatorMode;

    private String token;

    private String partnerCode;

    private String gid;

    private String gameCode;

    private String extsess;

    private String userId;

    private String clientSpinId;

    private BigDecimal totalStake = BigDecimal.ZERO;

    private BigDecimal totalPayout = BigDecimal.ZERO;

    private BigDecimal netProfit = BigDecimal.ZERO;

    private String winningPocket;

    private PocketColor pocketColor;

    @Indexed
    private String status = "PENDING"; // PENDING | SETTLED | REFUNDED

    private String betTranId;

    private String winTranId;

    private List<BetRecord> bets = new ArrayList<>();

    private Instant createdAt = Instant.now();

    private Instant settledAt;

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public long getRoundNumber() { return roundNumber; }
    public void setRoundNumber(long roundNumber) { this.roundNumber = roundNumber; }
    public String getPlayerId() { return playerId; }
    public void setPlayerId(String playerId) { this.playerId = playerId; }
    public String getPlayerUsername() { return playerUsername; }
    public void setPlayerUsername(String playerUsername) { this.playerUsername = playerUsername; }
    public String getDisplayName() { return displayName; }
    public void setDisplayName(String displayName) { this.displayName = displayName; }
    public String getSessionId() { return sessionId; }
    public void setSessionId(String sessionId) { this.sessionId = sessionId; }
    public String getIdempotencyKey() { return idempotencyKey; }
    public void setIdempotencyKey(String idempotencyKey) { this.idempotencyKey = idempotencyKey; }
    public boolean isOperatorMode() { return operatorMode; }
    public void setOperatorMode(boolean operatorMode) { this.operatorMode = operatorMode; }
    public String getToken() { return token; }
    public void setToken(String token) { this.token = token; }
    public String getPartnerCode() { return partnerCode; }
    public void setPartnerCode(String partnerCode) { this.partnerCode = partnerCode; }
    public String getGid() { return gid; }
    public void setGid(String gid) { this.gid = gid; }
    public String getGameCode() { return gameCode; }
    public void setGameCode(String gameCode) { this.gameCode = gameCode; }
    public String getExtsess() { return extsess; }
    public void setExtsess(String extsess) { this.extsess = extsess; }
    public String getUserId() { return userId; }
    public void setUserId(String userId) { this.userId = userId; }
    public String getClientSpinId() { return clientSpinId; }
    public void setClientSpinId(String clientSpinId) { this.clientSpinId = clientSpinId; }
    public BigDecimal getTotalStake() { return totalStake; }
    public void setTotalStake(BigDecimal totalStake) { this.totalStake = totalStake; }
    public BigDecimal getTotalPayout() { return totalPayout; }
    public void setTotalPayout(BigDecimal totalPayout) { this.totalPayout = totalPayout; }
    public BigDecimal getNetProfit() { return netProfit; }
    public void setNetProfit(BigDecimal netProfit) { this.netProfit = netProfit; }
    public String getWinningPocket() { return winningPocket; }
    public void setWinningPocket(String winningPocket) { this.winningPocket = winningPocket; }
    public PocketColor getPocketColor() { return pocketColor; }
    public void setPocketColor(PocketColor pocketColor) { this.pocketColor = pocketColor; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public String getBetTranId() { return betTranId; }
    public void setBetTranId(String betTranId) { this.betTranId = betTranId; }
    public String getWinTranId() { return winTranId; }
    public void setWinTranId(String winTranId) { this.winTranId = winTranId; }
    public List<BetRecord> getBets() { return bets; }
    public void setBets(List<BetRecord> bets) { this.bets = bets; }
    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
    public Instant getSettledAt() { return settledAt; }
    public void setSettledAt(Instant settledAt) { this.settledAt = settledAt; }
}

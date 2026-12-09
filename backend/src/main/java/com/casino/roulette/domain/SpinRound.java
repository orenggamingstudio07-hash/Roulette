package com.casino.roulette.domain;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

@Document(collection = "spin_rounds")
public class SpinRound {

    @Id
    private String id;

    @Indexed(unique = true)
    private long roundNumber;

    private String winningPocket;

    private int wheelIndex;

    private PocketColor pocketColor;

    private BigDecimal totalBetAmount;

    private BigDecimal totalPayoutAmount;

    private BigDecimal netHouseProfit;

    private String serverSeed;

    private String serverSeedHash;

    private String clientSeed;

    private long nonce;

    private String playerId;

    private String playerUsername;

    private String sessionId;

    private String houseProfitMode = HouseProfitMode.STANDARD_FAIR.name();

    private boolean profitAdjusted;

    private List<BetRecord> bets = new ArrayList<>();

    private Instant createdAt = Instant.now();

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public long getRoundNumber() { return roundNumber; }
    public void setRoundNumber(long roundNumber) { this.roundNumber = roundNumber; }
    public String getWinningPocket() { return winningPocket; }
    public void setWinningPocket(String winningPocket) { this.winningPocket = winningPocket; }
    public int getWheelIndex() { return wheelIndex; }
    public void setWheelIndex(int wheelIndex) { this.wheelIndex = wheelIndex; }
    public PocketColor getPocketColor() { return pocketColor; }
    public void setPocketColor(PocketColor pocketColor) { this.pocketColor = pocketColor; }
    public BigDecimal getTotalBetAmount() { return totalBetAmount; }
    public void setTotalBetAmount(BigDecimal totalBetAmount) { this.totalBetAmount = totalBetAmount; }
    public BigDecimal getTotalPayoutAmount() { return totalPayoutAmount; }
    public void setTotalPayoutAmount(BigDecimal totalPayoutAmount) { this.totalPayoutAmount = totalPayoutAmount; }
    public BigDecimal getNetHouseProfit() { return netHouseProfit; }
    public void setNetHouseProfit(BigDecimal netHouseProfit) { this.netHouseProfit = netHouseProfit; }
    public String getServerSeed() { return serverSeed; }
    public void setServerSeed(String serverSeed) { this.serverSeed = serverSeed; }
    public String getServerSeedHash() { return serverSeedHash; }
    public void setServerSeedHash(String serverSeedHash) { this.serverSeedHash = serverSeedHash; }
    public String getClientSeed() { return clientSeed; }
    public void setClientSeed(String clientSeed) { this.clientSeed = clientSeed; }
    public long getNonce() { return nonce; }
    public void setNonce(long nonce) { this.nonce = nonce; }
    public String getPlayerId() { return playerId; }
    public void setPlayerId(String playerId) { this.playerId = playerId; }
    public String getPlayerUsername() { return playerUsername; }
    public void setPlayerUsername(String playerUsername) { this.playerUsername = playerUsername; }
    public String getSessionId() { return sessionId; }
    public void setSessionId(String sessionId) { this.sessionId = sessionId; }
    public String getHouseProfitMode() { return houseProfitMode; }
    public void setHouseProfitMode(String houseProfitMode) { this.houseProfitMode = houseProfitMode; }
    public boolean isProfitAdjusted() { return profitAdjusted; }
    public void setProfitAdjusted(boolean profitAdjusted) { this.profitAdjusted = profitAdjusted; }
    public List<BetRecord> getBets() { return bets; }
    public void setBets(List<BetRecord> bets) { this.bets = bets; }
    public void addBet(BetRecord bet) {
        bets.add(bet);
    }
    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
}

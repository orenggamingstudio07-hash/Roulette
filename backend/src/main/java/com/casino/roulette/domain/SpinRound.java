package com.casino.roulette.domain;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "spin_rounds")
public class SpinRound {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true)
    private long roundNumber;

    @Column(nullable = false, length = 4)
    private String winningPocket;

    @Column(nullable = false)
    private int wheelIndex;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private PocketColor pocketColor;

    @Column(nullable = false, precision = 15, scale = 2)
    private BigDecimal totalBetAmount;

    @Column(nullable = false, precision = 15, scale = 2)
    private BigDecimal totalPayoutAmount;

    @Column(nullable = false, precision = 15, scale = 2)
    private BigDecimal netHouseProfit;

    @Column(nullable = false, length = 128)
    private String serverSeed;

    @Column(nullable = false, length = 128)
    private String serverSeedHash;

    @Column(nullable = false, length = 128)
    private String clientSeed;

    @Column(nullable = false)
    private long nonce;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "player_id", nullable = false)
    private Player player;

    @OneToMany(mappedBy = "round", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<BetRecord> bets = new ArrayList<>();

    @Column(nullable = false)
    private Instant createdAt = Instant.now();

    public Long getId() { return id; }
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
    public Player getPlayer() { return player; }
    public void setPlayer(Player player) { this.player = player; }
    public List<BetRecord> getBets() { return bets; }
    public void addBet(BetRecord bet) {
        bets.add(bet);
        bet.setRound(this);
    }
    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
}

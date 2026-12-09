package com.casino.roulette.domain;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.math.BigDecimal;
import java.time.Instant;

@Document(collection = "players")
public class Player {

    @Id
    private String id;

    private Long version = 0L;

    @Indexed(unique = true)
    private String username;

    private String displayName;

    private BigDecimal balance = BigDecimal.ZERO;

    private BigDecimal totalWagered = BigDecimal.ZERO;

    private BigDecimal totalWon = BigDecimal.ZERO;

    private PlayerStatus status = PlayerStatus.ACTIVE;

    private Instant createdAt = Instant.now();

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public Long getVersion() { return version; }
    public void setVersion(Long version) { this.version = version; }
    public String getUsername() { return username; }
    public void setUsername(String username) { this.username = username; }
    public String getDisplayName() { return displayName; }
    public void setDisplayName(String displayName) { this.displayName = displayName; }
    public BigDecimal getBalance() { return balance; }
    public void setBalance(BigDecimal balance) { this.balance = balance; }
    public BigDecimal getTotalWagered() { return totalWagered; }
    public void setTotalWagered(BigDecimal totalWagered) { this.totalWagered = totalWagered; }
    public BigDecimal getTotalWon() { return totalWon; }
    public void setTotalWon(BigDecimal totalWon) { this.totalWon = totalWon; }
    public PlayerStatus getStatus() { return status; }
    public void setStatus(PlayerStatus status) { this.status = status; }
    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
}

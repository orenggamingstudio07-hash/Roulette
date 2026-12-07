package com.casino.roulette.dto;

import com.casino.roulette.domain.BetType;
import com.casino.roulette.domain.PlayerStatus;
import com.casino.roulette.domain.PocketColor;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Map;

public final class AdminDtos {

    private AdminDtos() {}

    public record DashboardStatsResponse(
            long totalSpins,
            BigDecimal totalWagered,
            BigDecimal totalPayouts,
            BigDecimal netGgr,
            double actualRtpPercent,
            double theoreticalRtpPercent,
            long activePlayers,
            long suspendedPlayers,
            Map<String, Long> colorCounts,
            Map<String, Long> pocketCounts,
            List<RoundSummaryDto> recentRounds
    ) {}

    public record BetDetailDto(
            String id,
            BetType betType,
            String numbersCsv,
            BigDecimal stake,
            BigDecimal payout,
            boolean won
    ) {}

    public record RoundSummaryDto(
            String id,
            long roundNumber,
            String username,
            String sessionId,
            String winningPocket,
            PocketColor pocketColor,
            BigDecimal totalBetAmount,
            BigDecimal totalPayoutAmount,
            BigDecimal netHouseProfit,
            String serverSeed,
            String serverSeedHash,
            String clientSeed,
            long nonce,
            Instant createdAt,
            List<BetDetailDto> bets
    ) {}

    public record PlayerUpdateRequest(
            BigDecimal balanceDelta,
            PlayerStatus status
    ) {}

    public record TableConfigUpdateRequest(
            @NotBlank String tableName,
            @NotNull @DecimalMin("0.50") BigDecimal minBet,
            @NotNull @DecimalMin("1.00") BigDecimal maxBet,
            @NotNull @DecimalMin("1.00") BigDecimal maxStraightBet,
            boolean tableOpen,
            boolean provablyFairEnabled
    ) {}
}

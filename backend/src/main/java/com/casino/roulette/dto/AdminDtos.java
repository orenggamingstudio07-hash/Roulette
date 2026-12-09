package com.casino.roulette.dto;

import com.casino.roulette.domain.BetType;
import com.casino.roulette.domain.HouseProfitMode;
import com.casino.roulette.domain.PlayerStatus;
import com.casino.roulette.domain.PocketColor;
import com.casino.roulette.dto.GameDtos.PlayerDto;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Map;

public final class AdminDtos {

    private AdminDtos() {}

    public record HouseProfitConfigDto(
            boolean houseProfitControlEnabled,
            HouseProfitMode houseProfitMode,
            BigDecimal targetHouseProfitPercent,
            BigDecimal maxSpinPayoutLimit
    ) {}

    public record HouseProfitUpdateRequest(
            boolean houseProfitControlEnabled,
            @NotNull HouseProfitMode houseProfitMode,
            @NotNull @DecimalMin("0.00") @DecimalMax("60.00") BigDecimal targetHouseProfitPercent,
            @NotNull @DecimalMin("0.00") BigDecimal maxSpinPayoutLimit
    ) {}

    public record BetTypeAnalyticsDto(
            BetType betType,
            long betCount,
            long winCount,
            BigDecimal totalStaked,
            BigDecimal totalPaidOut,
            BigDecimal netHouseProfit,
            double actualRtpPercent
    ) {}

    public record ProfitTrendPointDto(
            long roundNumber,
            BigDecimal totalBetAmount,
            BigDecimal totalPayoutAmount,
            BigDecimal netHouseProfit,
            BigDecimal cumulativeHouseProfit,
            double cumulativeRtpPercent,
            Instant createdAt
    ) {}

    public record WalletLedgerDto(
            String id,
            String playerUsername,
            long roundNumber,
            String roundId,
            String entryType,
            BigDecimal amount,
            BigDecimal balanceBefore,
            BigDecimal balanceAfter,
            String tranId,
            Instant createdAt
    ) {}

    public record DashboardStatsResponse(
            long totalSpins,
            BigDecimal totalWagered,
            BigDecimal totalPayouts,
            BigDecimal netGgr,
            double actualRtpPercent,
            double theoreticalRtpPercent,
            double actualHouseEdgePercent,
            long activePlayers,
            long suspendedPlayers,
            long winningSpins,
            long losingSpins,
            BigDecimal avgBetPerSpin,
            BigDecimal avgPayoutPerSpin,
            BigDecimal biggestWinPayout,
            HouseProfitConfigDto houseProfitConfig,
            Map<String, Long> colorCounts,
            Map<String, Long> pocketCounts,
            List<BetTypeAnalyticsDto> betTypeBreakdown,
            List<ProfitTrendPointDto> profitTrend,
            List<PlayerDto> topPlayers,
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
            String houseProfitMode,
            boolean profitAdjusted,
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

    public record PageResponse<T>(
            List<T> items,
            int page,
            int size,
            long totalElements,
            int totalPages
    ) {}
}

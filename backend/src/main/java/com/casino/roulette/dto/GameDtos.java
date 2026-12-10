package com.casino.roulette.dto;

import com.casino.roulette.domain.BetType;
import com.casino.roulette.domain.PlayerStatus;
import com.casino.roulette.domain.PocketColor;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Map;

public final class GameDtos {

    private GameDtos() {}

    public record BetRequest(
            @NotNull(message = "Bet type is required")
            BetType betType,
            @NotEmpty(message = "Bet numbers are required")
            List<String> numbers,
            @NotNull(message = "Stake is required")
            @DecimalMin(value = "0.01", message = "Stake must be positive")
            BigDecimal stake
    ) {}

    public record SessionBootRequest(
            @NotBlank(message = "Session token is required")
            String token,
            @NotBlank(message = "Partner code is required")
            String partnerCode,
            String gid,
            String gameCode,
            String username,
            String userId,
            String currency,
            String lang,
            String extsess
    ) {}

    public record SpinRequest(
            @NotBlank(message = "Username is required")
            String username,
            String clientSeed,
            @Valid
            List<BetRequest> bets,
            Long roundNumber,
            String token,
            String partnerCode,
            String gid,
            String gameCode,
            String extsess,
            String userId,
            String clientSpinId,
            String sessionId
    ) {
        public SpinRequest(String username, String clientSeed, List<BetRequest> bets) {
            this(username, clientSeed, bets, null, null, null, null, null, null, null, null, null);
        }

        public SpinRequest(String username, String clientSeed, List<BetRequest> bets, Long roundNumber) {
            this(username, clientSeed, bets, roundNumber, null, null, null, null, null, null, null, null);
        }

        public SpinRequest(
                String username,
                String clientSeed,
                List<BetRequest> bets,
                Long roundNumber,
                String token,
                String partnerCode,
                String gid,
                String gameCode,
                String extsess
        ) {
            this(username, clientSeed, bets, roundNumber, token, partnerCode, gid, gameCode, extsess, null, null, null);
        }

        public SpinRequest(
                String username,
                String clientSeed,
                List<BetRequest> bets,
                Long roundNumber,
                String token,
                String partnerCode,
                String gid,
                String gameCode,
                String extsess,
                String userId,
                String clientSpinId
        ) {
            this(username, clientSeed, bets, roundNumber, token, partnerCode, gid, gameCode, extsess, userId, clientSpinId, null);
        }
    }

    public record RefundRequest(
            @NotBlank String token,
            @NotBlank String partnerCode,
            String userId,
            String gid,
            @NotNull @DecimalMin(value = "0.01") BigDecimal bet,
            @NotBlank String roundId,
            String username
    ) {
        public RefundRequest(
                String token,
                String partnerCode,
                String userId,
                String gid,
                BigDecimal bet,
                String roundId
        ) {
            this(token, partnerCode, userId, gid, bet, roundId, null);
        }
    }

    public record BetSettlement(
            BetType betType,
            List<String> numbers,
            BigDecimal stake,
            BigDecimal payout,
            boolean won
    ) {}

    public record SpinResponse(
            long roundNumber,
            String winningPocket,
            int wheelIndex,
            PocketColor pocketColor,
            BigDecimal totalStake,
            BigDecimal totalPayout,
            BigDecimal netProfit,
            BigDecimal updatedBalance,
            List<BetSettlement> betResults,
            String revealedServerSeed,
            String serverSeedHash,
            String clientSeed,
            long nonce,
            String nextServerSeedHash,
            long nextNonce,
            Instant timestamp
    ) {}

    public record RecentSpinDto(
            long roundNumber,
            String winningPocket,
            PocketColor pocketColor,
            BigDecimal totalBetAmount,
            BigDecimal totalPayoutAmount,
            Instant createdAt
    ) {}

    public record BetHistoryItemDto(
            String betId,
            String sessionId,
            long roundNumber,
            String username,
            BetType betType,
            List<String> numbers,
            BigDecimal stake,
            BigDecimal payout,
            BigDecimal netProfit,
            boolean won,
            String winningPocket,
            PocketColor pocketColor,
            Instant createdAt
    ) {}

    public record TableConfigDto(
            String tableName,
            BigDecimal minBet,
            BigDecimal maxBet,
            BigDecimal maxStraightBet,
            boolean tableOpen,
            boolean provablyFairEnabled
    ) {}

    public record PlayerDto(
            String id,
            String username,
            String displayName,
            BigDecimal balance,
            BigDecimal totalWagered,
            BigDecimal totalWon,
            PlayerStatus status
    ) {}

    public record PlaceRoundBetResponse(
            long roundNumber,
            String entryId,
            String sessionId,
            BigDecimal acceptedStake,
            BigDecimal playerTotalRoundStake,
            BigDecimal updatedBalance,
            long phaseRemainingMs
    ) {}

    public record PlayerRoundSettlementDto(
            long roundNumber,
            String winningPocket,
            PocketColor pocketColor,
            BigDecimal totalStake,
            BigDecimal totalPayout,
            BigDecimal netProfit,
            BigDecimal updatedBalance,
            List<BetSettlement> betResults,
            Instant settledAt
    ) {}

    public record GameStateResponse(
            List<String> wheelOrder,
            TableConfigDto tableConfig,
            String currentServerSeedHash,
            long nextNonce,
            List<RecentSpinDto> recentSpins,
            List<String> hotNumbers,
            List<String> coldNumbers,
            Map<String, Long> colorDistribution,
            Map<String, Long> pocketCounts,
            String roundPhase,
            long phaseRemainingMs,
            long currentRoundNumber,
            SpinResponse activeSpin,
            boolean opsEnabled,
            String providerCode,
            String gameCode,
            String defaultGid,
            String defaultCurrency,
            BigDecimal currentRoundPoolTotal,
            int currentRoundPlayerCount,
            List<BetSettlement> myCurrentRoundBets,
            BigDecimal myCurrentRoundStake,
            PlayerRoundSettlementDto mySpinResult
    ) {
        public GameStateResponse(
                List<String> wheelOrder,
                TableConfigDto tableConfig,
                String currentServerSeedHash,
                long nextNonce,
                List<RecentSpinDto> recentSpins,
                List<String> hotNumbers,
                List<String> coldNumbers,
                Map<String, Long> colorDistribution,
                Map<String, Long> pocketCounts,
                String roundPhase,
                long phaseRemainingMs,
                long currentRoundNumber,
                SpinResponse activeSpin,
                boolean opsEnabled,
                String providerCode,
                String gameCode,
                String defaultGid,
                String defaultCurrency
        ) {
            this(
                    wheelOrder,
                    tableConfig,
                    currentServerSeedHash,
                    nextNonce,
                    recentSpins,
                    hotNumbers,
                    coldNumbers,
                    colorDistribution,
                    pocketCounts,
                    roundPhase,
                    phaseRemainingMs,
                    currentRoundNumber,
                    activeSpin,
                    opsEnabled,
                    providerCode,
                    gameCode,
                    defaultGid,
                    defaultCurrency,
                    BigDecimal.ZERO,
                    0,
                    List.of(),
                    BigDecimal.ZERO,
                    null
            );
        }
    }

    public record TopUpRequest(
            @NotNull(message = "Amount is required")
            @DecimalMin(value = "1.00", message = "Minimum top-up is $1")
            @DecimalMax(value = "100000.00", message = "Maximum top-up is $100,000")
            BigDecimal amount
    ) {}

    public record VerifyRequest(
            @NotBlank String serverSeed,
            @NotBlank String serverSeedHash,
            @NotBlank String clientSeed,
            long nonce
    ) {}

    public record VerifyResponse(
            boolean hashMatches,
            String computedHash,
            int wheelIndex,
            String winningPocket,
            PocketColor pocketColor
    ) {}
}

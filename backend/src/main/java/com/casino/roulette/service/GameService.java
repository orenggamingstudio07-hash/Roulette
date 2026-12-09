package com.casino.roulette.service;

import com.casino.roulette.config.MongoConfig;
import com.casino.roulette.domain.*;
import com.casino.roulette.dto.GameDtos.*;
import com.casino.roulette.engine.AmericanWheel;
import com.casino.roulette.engine.ProvablyFairRng;
import com.casino.roulette.repository.PlayerRepository;
import com.casino.roulette.repository.SpinRoundRepository;
import com.casino.roulette.repository.TableConfigRepository;
import com.mongodb.client.MongoClient;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.*;
import java.util.function.Supplier;

@Service
public class GameService {

    private static final long BETTING_MS = 15_000L;
    private static final long SPIN_MS = 11_500L;
    private static final long RESULT_MS = 5_500L;

    private final PlayerRepository playerRepository;
    private final TableConfigRepository tableConfigRepository;
    private final SpinRoundRepository spinRoundRepository;
    private final ProvablyFairRng rng;
    private final OperationsWalletClient operationsWalletClient;
    private final WalletService walletService;
    private final IdempotencyService idempotencyService;
    private final TransactionTemplate transactionTemplate;
    private final MongoClient mongoClient;
    private final String mongoTransactionsMode;
    private final SettlementMode settlementMode;
    private final String providerCode;
    private final String providerGameCode;
    private final String defaultGid;
    private final String defaultCurrency;
    private final SecureRandom secureRandom = new SecureRandom();

    public GameService(
            PlayerRepository playerRepository,
            TableConfigRepository tableConfigRepository,
            SpinRoundRepository spinRoundRepository,
            ProvablyFairRng rng,
            OperationsWalletClient operationsWalletClient,
            WalletService walletService,
            IdempotencyService idempotencyService,
            TransactionTemplate transactionTemplate,
            MongoClient mongoClient,
            @Value("${app.mongo.transactions-enabled:auto}") String mongoTransactionsMode,
            @Value("${operations.wallet.settlement-mode:split_spin}") String settlementMode,
            @Value("${provider.code:AMERICAN_ROULETTE_VIP}") String providerCode,
            @Value("${provider.game-code:american_roulette}") String providerGameCode,
            @Value("${provider.default-gid:1001}") String defaultGid,
            @Value("${provider.default-currency:INR}") String defaultCurrency
    ) {
        this.playerRepository = playerRepository;
        this.tableConfigRepository = tableConfigRepository;
        this.spinRoundRepository = spinRoundRepository;
        this.rng = rng;
        this.operationsWalletClient = operationsWalletClient;
        this.walletService = walletService;
        this.idempotencyService = idempotencyService;
        this.transactionTemplate = transactionTemplate;
        this.mongoClient = mongoClient;
        this.mongoTransactionsMode = mongoTransactionsMode;
        this.settlementMode = SettlementMode.fromConfig(settlementMode);
        this.providerCode = hasText(providerCode) ? providerCode.trim() : "AMERICAN_ROULETTE_VIP";
        this.providerGameCode = hasText(providerGameCode) ? providerGameCode.trim() : "american_roulette";
        this.defaultGid = hasText(defaultGid) ? defaultGid.trim() : "1001";
        this.defaultCurrency = hasText(defaultCurrency) ? defaultCurrency.trim().toUpperCase(Locale.ROOT) : "INR";
    }

    public synchronized GameStateResponse getGameState() {
        TableConfig config = getOrCreateConfigForUpdate();
        Instant now = Instant.now();

        String roundPhase;
        long phaseRemainingMs;
        SpinResponse activeSpin = null;

        if (config.getSpinStartedAt() != null) {
            long elapsed = Math.max(0L, Duration.between(config.getSpinStartedAt(), now).toMillis());
            if (elapsed < SPIN_MS) {
                roundPhase = "SPINNING";
                phaseRemainingMs = SPIN_MS - elapsed;
                activeSpin = loadSpinResponseById(config.getLastSpinRoundId(), config);
            } else if (elapsed < SPIN_MS + RESULT_MS) {
                roundPhase = "RESULT";
                phaseRemainingMs = (SPIN_MS + RESULT_MS) - elapsed;
                activeSpin = loadSpinResponseById(config.getLastSpinRoundId(), config);
            } else {
                // Spin & result window completed: open next 15s betting window
                config.setSpinStartedAt(null);
                config.setLastSpinRoundId(null);
                config.setBettingStartedAt(now);
                config.setActiveRoundNumber(spinRoundRepository.findMaxRoundNumber() + 1);
                tableConfigRepository.save(config);
                roundPhase = "BETTING";
                phaseRemainingMs = BETTING_MS;
            }
        } else {
            long elapsed = Math.max(0L, Duration.between(config.getBettingStartedAt(), now).toMillis());
            if (elapsed >= BETTING_MS + 2500L) {
                // Stale timer after idle gap: start a fresh 15s betting window
                config.setBettingStartedAt(now);
                config.setActiveRoundNumber(spinRoundRepository.findMaxRoundNumber() + 1);
                tableConfigRepository.save(config);
                phaseRemainingMs = BETTING_MS;
            } else {
                phaseRemainingMs = Math.max(0L, BETTING_MS - elapsed);
            }
            roundPhase = "BETTING";
        }

        List<SpinRound> recent = spinRoundRepository.findAllByOrderByRoundNumberDesc(PageRequest.of(0, 50));

        List<RecentSpinDto> recentDtos = recent.stream()
                .limit(20)
                .map(r -> new RecentSpinDto(
                        r.getRoundNumber(),
                        r.getWinningPocket(),
                        r.getPocketColor(),
                        r.getTotalBetAmount(),
                        r.getTotalPayoutAmount(),
                        r.getCreatedAt()
                ))
                .toList();

        Map<String, Long> freq = new LinkedHashMap<>();
        for (String pocket : AmericanWheel.WHEEL_ORDER) {
            freq.put(pocket, 0L);
        }
        Map<String, Long> colorDist = new LinkedHashMap<>();
        colorDist.put("RED", 0L);
        colorDist.put("BLACK", 0L);
        colorDist.put("GREEN", 0L);

        for (SpinRound round : recent) {
            freq.merge(round.getWinningPocket(), 1L, Long::sum);
            colorDist.merge(round.getPocketColor().name(), 1L, Long::sum);
        }

        List<String> hotNumbers = freq.entrySet().stream()
                .sorted(Map.Entry.<String, Long>comparingByValue().reversed())
                .limit(5)
                .map(Map.Entry::getKey)
                .toList();

        List<String> coldNumbers = freq.entrySet().stream()
                .sorted(Map.Entry.comparingByValue())
                .limit(5)
                .map(Map.Entry::getKey)
                .toList();

        return new GameStateResponse(
                AmericanWheel.WHEEL_ORDER,
                toConfigDto(config),
                config.getCurrentServerSeedHash(),
                config.getNextNonce(),
                recentDtos,
                hotNumbers,
                coldNumbers,
                colorDist,
                freq,
                roundPhase,
                phaseRemainingMs,
                config.getActiveRoundNumber(),
                activeSpin,
                operationsWalletClient.isEnabled(),
                providerCode,
                providerGameCode,
                defaultGid,
                defaultCurrency
        );
    }

    public PlayerDto bootOperatorSession(SessionBootRequest request) {
        BigDecimal authoritativeBalance = operationsWalletClient.fetchBalance(
                request.token().trim(),
                request.partnerCode().trim()
        );
        String rawName = hasText(request.username())
                ? request.username().trim()
                : (hasText(request.userId()) ? request.userId().trim() : "player");
        String playerKey = resolvePlayerKey(rawName, request.partnerCode());

        Player player = playerRepository.findByUsername(playerKey)
                .orElseGet(() -> {
                    Player p = new Player();
                    p.setUsername(playerKey);
                    p.setDisplayName(rawName);
                    return p;
                });
        player.setDisplayName(rawName);
        player.setBalance(authoritativeBalance);
        return toPlayerDto(playerRepository.save(player));
    }

    public BigDecimal refundAbortedRound(RefundRequest request) {
        String effectiveGid = hasText(request.gid()) ? request.gid().trim() : defaultGid;
        BigDecimal refundedBalance = operationsWalletClient.refundTransfer(
                request.token().trim(),
                request.partnerCode().trim(),
                request.userId(),
                effectiveGid,
                request.bet(),
                request.roundId().trim()
        );
        String lookupName = hasText(request.username())
                ? request.username().trim()
                : (hasText(request.userId()) ? request.userId().trim() : null);
        if (lookupName != null) {
            String playerKey = resolvePlayerKey(lookupName, request.partnerCode());
            playerRepository.findByUsername(playerKey).ifPresent(p ->
                    walletService.syncAuthoritativeBalance(
                            p,
                            refundedBalance,
                            BigDecimal.ZERO,
                            BigDecimal.ZERO,
                            "REFUND",
                            0L,
                            request.roundId().trim(),
                            effectiveGid + "-" + request.roundId().trim() + "-refund"
                    )
            );
        }
        return refundedBalance;
    }

    public PlayerDto getOrCreatePlayer(String username) {
        if (operationsWalletClient.isEnabled()) {
            throw new IllegalStateException("Standalone demo wallet is disabled when OPS_ENABLED=true.");
        }
        String normalized = username.trim().toLowerCase(Locale.ROOT);
        Player player = playerRepository.findByUsername(normalized)
                .orElseGet(() -> {
                    Player p = new Player();
                    p.setUsername(normalized);
                    p.setDisplayName(username.trim());
                    p.setBalance(new BigDecimal("10000.00"));
                    return playerRepository.save(p);
                });
        return toPlayerDto(player);
    }

    public PlayerDto topUpPlayer(String username, TopUpRequest request) {
        if (operationsWalletClient.isEnabled()) {
            throw new IllegalStateException("Demo top-up is disabled when OPS_ENABLED=true.");
        }
        String normalized = username.trim().toLowerCase(Locale.ROOT);
        Player player = playerRepository.findByUsername(normalized)
                .orElseThrow(() -> new NoSuchElementException("Player not found: " + username));
        if (player.getStatus() == PlayerStatus.SUSPENDED) {
            throw new IllegalStateException("Account is suspended by casino administration");
        }
        BigDecimal nextBalance = player.getBalance().add(request.amount()).setScale(2, RoundingMode.HALF_UP);
        Player saved = walletService.syncAuthoritativeBalance(
                player,
                nextBalance,
                BigDecimal.ZERO,
                BigDecimal.ZERO,
                "TOPUP",
                0L,
                "topup",
                "topup-" + System.currentTimeMillis()
        );
        return toPlayerDto(saved);
    }

    public synchronized SpinResponse spin(SpinRequest request) {
        return spin(request, null);
    }

    public synchronized SpinResponse spin(SpinRequest request, String idempotencyHeader) {
        TableConfig config = getOrCreateConfigForUpdate();
        if (!config.isTableOpen()) {
            throw new IllegalStateException("Table is currently closed for maintenance by Admin");
        }

        // Idempotency: if another tab/refresh already spun this exact round, return that round's outcome
        if (request.roundNumber() != null
                && config.getSpinStartedAt() != null
                && config.getLastSpinRoundId() != null
                && Objects.equals(request.roundNumber(), config.getActiveRoundNumber())) {
            SpinResponse existing = loadSpinResponseById(config.getLastSpinRoundId(), config);
            if (existing != null) {
                return existing;
            }
        }

        boolean operatorMode = hasText(request.token()) && hasText(request.partnerCode());
        if (operationsWalletClient.isEnabled() && !operatorMode) {
            throw new IllegalStateException("Operator session (token and partnerCode) is required when OPS_ENABLED=true.");
        }
        String normalizedUser = resolvePlayerKey(request.username(), request.partnerCode());
        Player player = operatorMode
                ? playerRepository.findByUsername(normalizedUser).orElseGet(() -> {
                    Player p = new Player();
                    p.setUsername(normalizedUser);
                    p.setDisplayName(request.username().trim());
                    p.setBalance(BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP));
                    return playerRepository.save(p);
                })
                : playerRepository.findByUsername(normalizedUser)
                        .orElseThrow(() -> new NoSuchElementException("Player not found: " + request.username()));

        if (player.getStatus() == PlayerStatus.SUSPENDED) {
            throw new IllegalStateException("Your account is suspended. Contact table administrator.");
        }

        // Persistent MongoDB idempotency lookup (x-idempotency-key header or clientSpinId)
        String idempotencyKey = resolveIdempotencyKey(idempotencyHeader, request, operatorMode, normalizedUser);
        IdempotencyRecord existingRecord = idempotencyKey != null
                ? idempotencyService.find(idempotencyKey).orElse(null)
                : null;
        if (existingRecord != null && existingRecord.getCompletedResponse() != null) {
            return existingRecord.getCompletedResponse();
        }

        // Validate every bet & compute total stake
        List<BetRequest> rawBets = request.bets() == null ? List.of() : request.bets();
        List<ValidatedBet> validatedBets = new ArrayList<>(rawBets.size());
        BigDecimal totalStake = BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);

        for (BetRequest betReq : rawBets) {
            BigDecimal stake = betReq.stake().setScale(2, RoundingMode.HALF_UP);
            if (stake.compareTo(config.getMinBet()) < 0) {
                throw new IllegalArgumentException("Bet stake " + stake + " is below table minimum " + config.getMinBet());
            }
            if (betReq.betType() == BetType.STRAIGHT && stake.compareTo(config.getMaxStraightBet()) > 0) {
                throw new IllegalArgumentException("Straight-up bet " + stake + " exceeds max straight limit " + config.getMaxStraightBet());
            }
            List<String> canonicalNumbers = AmericanWheel.validateBetNumbers(betReq.betType(), betReq.numbers());
            validatedBets.add(new ValidatedBet(betReq.betType(), canonicalNumbers, stake));
            totalStake = totalStake.add(stake);
        }

        if (operatorMode && totalStake.compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalArgumentException("Place at least one bet before spinning.");
        }

        if (totalStake.compareTo(config.getMaxBet()) > 0) {
            throw new IllegalArgumentException("Total spin wager " + totalStake + " exceeds table maximum " + config.getMaxBet());
        }

        if (!operatorMode && player.getBalance().compareTo(totalStake) < 0) {
            throw new IllegalArgumentException("Insufficient balance (" + player.getBalance() + ") for total wager " + totalStake);
        }

        // Provably fair spin execution (reuses frozen intent on transient retry)
        String serverSeed = existingRecord != null ? existingRecord.getServerSeed() : config.getCurrentServerSeed();
        String serverSeedHash = existingRecord != null ? existingRecord.getServerSeedHash() : config.getCurrentServerSeedHash();
        long nonce = existingRecord != null ? existingRecord.getNonce() : config.getNextNonce();
        String clientSeed = (request.clientSeed() == null || request.clientSeed().isBlank())
                ? "monte-carlo-default"
                : request.clientSeed().trim();

        int wheelIndex = existingRecord != null
                ? existingRecord.getWheelIndex()
                : rng.derivePocketIndex(serverSeed, clientSeed, nonce);
        String winningPocket = AmericanWheel.getPocketAt(wheelIndex);
        PocketColor pocketColor = AmericanWheel.getColor(winningPocket);

        HouseProfitMode activeProfitMode = config.getHouseProfitMode() != null
                ? config.getHouseProfitMode()
                : HouseProfitMode.STANDARD_FAIR;
        boolean profitAdjusted = false;
        if (existingRecord == null
                && config.isHouseProfitControlEnabled()
                && activeProfitMode != HouseProfitMode.STANDARD_FAIR
                && !validatedBets.isEmpty()) {
            BigDecimal naturalPayout = computeBetsPayout(validatedBets, winningPocket);
            int adjustedIndex = applyHouseProfitControlIfNeeded(wheelIndex, validatedBets, totalStake, naturalPayout, config);
            if (adjustedIndex != wheelIndex) {
                wheelIndex = adjustedIndex;
                winningPocket = AmericanWheel.getPocketAt(wheelIndex);
                pocketColor = AmericanWheel.getColor(winningPocket);
                profitAdjusted = true;
            }
        }

        // Settle bets
        BigDecimal totalPayout = BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        List<BetSettlement> settlements = new ArrayList<>(validatedBets.size());

        long nextRoundNum = existingRecord != null
                ? existingRecord.getRoundNumber()
                : spinRoundRepository.findMaxRoundNumber() + 1;
        String roundId = existingRecord != null ? existingRecord.getRoundId() : "rnd" + nextRoundNum;
        String effectiveGid = hasText(request.gid()) ? request.gid().trim() : defaultGid;
        String betTranId = existingRecord != null
                ? existingRecord.getBetTranId()
                : settlementMode.betTranId(effectiveGid, roundId);
        String winTranId = existingRecord != null
                ? existingRecord.getWinTranId()
                : settlementMode.winTranId(effectiveGid, roundId);
        String sessionId = existingRecord != null ? existingRecord.getSessionId() : resolveSessionId(request);

        if (idempotencyKey != null && existingRecord == null) {
            existingRecord = new IdempotencyRecord();
            existingRecord.setId(idempotencyKey);
            existingRecord.setRoundNumber(nextRoundNum);
            existingRecord.setRoundId(roundId);
            existingRecord.setBetTranId(betTranId);
            existingRecord.setWinTranId(winTranId);
            existingRecord.setSessionId(sessionId);
            existingRecord.setServerSeed(serverSeed);
            existingRecord.setServerSeedHash(serverSeedHash);
            existingRecord.setNonce(nonce);
            existingRecord.setWheelIndex(wheelIndex);
            existingRecord.setBetSettled(false);
            existingRecord = idempotencyService.save(existingRecord);
        }

        SpinRound round = new SpinRound();
        round.setRoundNumber(nextRoundNum);
        round.setWinningPocket(winningPocket);
        round.setWheelIndex(wheelIndex);
        round.setPocketColor(pocketColor);
        round.setTotalBetAmount(totalStake);
        round.setServerSeed(serverSeed);
        round.setServerSeedHash(serverSeedHash);
        round.setClientSeed(clientSeed);
        round.setNonce(nonce);
        round.setPlayerId(player.getId());
        round.setPlayerUsername(player.getUsername());
        round.setSessionId(sessionId);
        round.setHouseProfitMode(activeProfitMode.name());
        round.setProfitAdjusted(profitAdjusted);

        for (ValidatedBet vb : validatedBets) {
            boolean won = vb.numbers().contains(winningPocket);
            BigDecimal payout = won
                    ? vb.stake().multiply(BigDecimal.valueOf(vb.betType().getPayoutMultiplier() + 1L)).setScale(2, RoundingMode.HALF_UP)
                    : BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
            totalPayout = totalPayout.add(payout);

            BetRecord record = new BetRecord();
            record.setBetType(vb.betType());
            record.setNumbersCsv(String.join(",", vb.numbers()));
            record.setStake(vb.stake());
            record.setPayout(payout);
            record.setWon(won);
            round.addBet(record);

            settlements.add(new BetSettlement(vb.betType(), vb.numbers(), vb.stake(), payout, won));
        }

        BigDecimal netHouseProfit = totalStake.subtract(totalPayout).setScale(2, RoundingMode.HALF_UP);
        round.setTotalPayoutAmount(totalPayout);
        round.setNetHouseProfit(netHouseProfit);

        // Settle via Operations credit-transfer (2052) before committing or revealing outcome
        BigDecimal authoritativeBalance = operatorMode
                ? settleOperatorWallet(
                        request,
                        player,
                        effectiveGid,
                        roundId,
                        betTranId,
                        winTranId,
                        totalStake,
                        totalPayout,
                        idempotencyKey,
                        existingRecord
                )
                : null;

        final BigDecimal finalTotalStake = totalStake;
        final BigDecimal finalTotalPayout = totalPayout;
        final int finalWheelIndex = wheelIndex;
        final String finalWinningPocket = winningPocket;
        final PocketColor finalPocketColor = pocketColor;
        final String finalTranId = (finalTotalPayout.compareTo(BigDecimal.ZERO) > 0 && settlementMode != SettlementMode.COMBINED_SPIN)
                ? winTranId
                : betTranId;

        try {
            SpinResponse spinResponse = executeInTransaction(() -> {
                Player updatedPlayer = player;
                if (operatorMode) {
                    updatedPlayer = walletService.syncAuthoritativeBalance(
                            updatedPlayer,
                            authoritativeBalance,
                            finalTotalStake,
                            finalTotalPayout,
                            "OPS_SYNC",
                            nextRoundNum,
                            roundId,
                            finalTranId
                    );
                } else {
                    updatedPlayer = walletService.debitBet(updatedPlayer, finalTotalStake, nextRoundNum, roundId, betTranId);
                    if (finalTotalPayout.compareTo(BigDecimal.ZERO) > 0) {
                        updatedPlayer = walletService.creditWin(updatedPlayer, finalTotalPayout, nextRoundNum, roundId, winTranId);
                    }
                }

                SpinRound savedRound = spinRoundRepository.save(round);

                // Rotate server seed & record spin timestamp for refresh-proof table clock
                String nextServerSeed = rng.generateServerSeed();
                String nextServerSeedHash = rng.sha256(nextServerSeed);
                long nextNonce = nonce + 1;
                config.setCurrentServerSeed(nextServerSeed);
                config.setCurrentServerSeedHash(nextServerSeedHash);
                config.setNextNonce(nextNonce);
                config.setSpinStartedAt(Instant.now());
                config.setActiveRoundNumber(nextRoundNum);
                config.setLastSpinRoundId(savedRound.getId());
                config.setUpdatedAt(Instant.now());
                tableConfigRepository.save(config);

                return new SpinResponse(
                        nextRoundNum,
                        finalWinningPocket,
                        finalWheelIndex,
                        finalPocketColor,
                        finalTotalStake,
                        finalTotalPayout,
                        finalTotalPayout.subtract(finalTotalStake).setScale(2, RoundingMode.HALF_UP),
                        updatedPlayer.getBalance(),
                        settlements,
                        serverSeed,
                        serverSeedHash,
                        clientSeed,
                        nonce,
                        nextServerSeedHash,
                        nextNonce,
                        savedRound.getCreatedAt()
                );
            });

            if (idempotencyKey != null && existingRecord != null) {
                existingRecord.setBetSettled(true);
                existingRecord.setBetSettledBalance(spinResponse.updatedBalance());
                existingRecord.setCompletedResponse(spinResponse);
                idempotencyService.save(existingRecord);
            }
            return spinResponse;
        } catch (RuntimeException persistenceEx) {
            if (operatorMode) {
                tryRefundBet(request, effectiveGid, totalStake, nextRoundNum, roundId, player);
            }
            if (idempotencyKey != null) {
                idempotencyService.delete(idempotencyKey);
            }
            throw persistenceEx;
        }
    }

    private SpinResponse executeInTransaction(Supplier<SpinResponse> action) {
        if (MongoConfig.supportsTransactions(mongoClient, mongoTransactionsMode)) {
            return transactionTemplate.execute(status -> action.get());
        }
        return action.get();
    }

    private BigDecimal settleOperatorWallet(
            SpinRequest request,
            Player player,
            String effectiveGid,
            String roundId,
            String betTranId,
            String winTranId,
            BigDecimal totalStake,
            BigDecimal totalPayout,
            String idempotencyKey,
            IdempotencyRecord existingRecord
    ) {
        String token = request.token().trim();
        String partnerCode = request.partnerCode().trim();

        if (settlementMode == SettlementMode.COMBINED_SPIN) {
            try {
                return operationsWalletClient.creditTransfer(
                        token,
                        partnerCode,
                        request.userId(),
                        effectiveGid,
                        totalStake,
                        totalPayout,
                        "spin",
                        betTranId,
                        1,
                        roundId
                );
            } catch (OperationsWalletClient.WalletBusinessRefusalException | OperationsWalletClient.WalletSessionExpiredException ex) {
                if (idempotencyKey != null) idempotencyService.delete(idempotencyKey);
                throw ex;
            }
        }

        // Two-call split settlement:
        // Call 1: bet = totalStake, win = 0 (game_type "spin" with -1, or "bet" with -bet)
        BigDecimal balanceAfterBet;
        if (existingRecord != null && existingRecord.isBetSettled() && existingRecord.getBetSettledBalance() != null) {
            balanceAfterBet = existingRecord.getBetSettledBalance();
        } else {
            try {
                balanceAfterBet = operationsWalletClient.creditTransfer(
                        token,
                        partnerCode,
                        request.userId(),
                        effectiveGid,
                        totalStake,
                        BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP),
                        settlementMode.betGameType,
                        betTranId,
                        1,
                        roundId
                );
            } catch (OperationsWalletClient.WalletBusinessRefusalException | OperationsWalletClient.WalletSessionExpiredException ex) {
                if (idempotencyKey != null) idempotencyService.delete(idempotencyKey);
                throw ex;
            }

            if (existingRecord != null) {
                existingRecord.setBetSettled(true);
                existingRecord.setBetSettledBalance(balanceAfterBet);
                idempotencyService.save(existingRecord);
            }
        }

        if (totalPayout.compareTo(BigDecimal.ZERO) <= 0) {
            return balanceAfterBet;
        }

        // Call 2 (only if win > 0): bet = 0, win = totalPayout (game_type "spin" with -2, or "win" with -win)
        try {
            return operationsWalletClient.creditTransfer(
                    token,
                    partnerCode,
                    request.userId(),
                    effectiveGid,
                    BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP),
                    totalPayout,
                    settlementMode.winGameType,
                    winTranId,
                    1,
                    roundId
            );
        } catch (OperationsWalletClient.WalletTransientException transientEx) {
            // Keep persisted IdempotencyRecord (betSettled=true) so retry skips Call 1 and only retries Call 2
            throw transientEx;
        } catch (RuntimeException winEx) {
            long roundNum = existingRecord != null ? existingRecord.getRoundNumber() : 0L;
            tryRefundBet(request, effectiveGid, totalStake, roundNum, roundId, player);
            if (idempotencyKey != null) idempotencyService.delete(idempotencyKey);
            throw winEx;
        }
    }

    private void tryRefundBet(
            SpinRequest request,
            String effectiveGid,
            BigDecimal totalStake,
            long roundNumber,
            String roundId,
            Player player
    ) {
        try {
            BigDecimal refundedBalance = operationsWalletClient.refundTransfer(
                    request.token().trim(),
                    request.partnerCode().trim(),
                    request.userId(),
                    effectiveGid,
                    totalStake,
                    roundId
            );
            walletService.syncAuthoritativeBalance(
                    player,
                    refundedBalance,
                    BigDecimal.ZERO,
                    BigDecimal.ZERO,
                    "REFUND",
                    roundNumber,
                    roundId,
                    effectiveGid + "-" + roundId + "-refund"
            );
        } catch (RuntimeException ignored) {
            // Preserve original failure if refund call also fails
        }
    }

    private SpinResponse loadSpinResponseById(String roundId, TableConfig config) {
        if (roundId == null) return null;
        return spinRoundRepository.findById(roundId).map(r -> {
            List<BetSettlement> settlements = r.getBets().stream()
                    .map(b -> new BetSettlement(
                            b.getBetType(),
                            Arrays.asList(b.getNumbersCsv().split(",")),
                            b.getStake(),
                            b.getPayout(),
                            b.isWon()
                    ))
                    .toList();
            BigDecimal currentBalance = r.getPlayerId() == null
                    ? BigDecimal.ZERO
                    : playerRepository.findById(r.getPlayerId()).map(Player::getBalance).orElse(BigDecimal.ZERO);
            return new SpinResponse(
                    r.getRoundNumber(),
                    r.getWinningPocket(),
                    r.getWheelIndex(),
                    r.getPocketColor(),
                    r.getTotalBetAmount(),
                    r.getTotalPayoutAmount(),
                    r.getTotalPayoutAmount().subtract(r.getTotalBetAmount()).setScale(2, RoundingMode.HALF_UP),
                    currentBalance,
                    settlements,
                    r.getServerSeed(),
                    r.getServerSeedHash(),
                    r.getClientSeed(),
                    r.getNonce(),
                    config.getCurrentServerSeedHash(),
                    config.getNextNonce(),
                    r.getCreatedAt()
            );
        }).orElse(null);
    }

    public VerifyResponse verifyFairness(VerifyRequest request) {
        String computedHash = rng.sha256(request.serverSeed().trim());
        boolean hashMatches = computedHash.equalsIgnoreCase(request.serverSeedHash().trim());
        int wheelIndex = rng.derivePocketIndex(request.serverSeed().trim(), request.clientSeed().trim(), request.nonce());
        String pocket = AmericanWheel.getPocketAt(wheelIndex);
        return new VerifyResponse(
                hashMatches,
                computedHash,
                wheelIndex,
                pocket,
                AmericanWheel.getColor(pocket)
        );
    }

    public List<RecentSpinDto> getHistory(int limit) {
        int safeLimit = Math.max(1, Math.min(limit, 100));
        return spinRoundRepository.findAllByOrderByRoundNumberDesc(PageRequest.of(0, safeLimit)).stream()
                .map(r -> new RecentSpinDto(
                        r.getRoundNumber(),
                        r.getWinningPocket(),
                        r.getPocketColor(),
                        r.getTotalBetAmount(),
                        r.getTotalPayoutAmount(),
                        r.getCreatedAt()
                ))
                .toList();
    }

    public List<BetHistoryItemDto> getBetHistory(String username, String partnerCode, String sessionId, int limit) {
        int safeLimit = Math.max(1, Math.min(limit, 200));
        PageRequest page = PageRequest.of(0, safeLimit);

        List<SpinRound> rounds;
        if (hasText(username)) {
            String playerKey = resolvePlayerKey(username, partnerCode);
            rounds = spinRoundRepository.findByPlayerUsernameOrderByRoundNumberDesc(playerKey, page);
        } else if (hasText(sessionId)) {
            rounds = spinRoundRepository.findBySessionIdOrderByRoundNumberDesc(sessionId.trim(), page);
        } else {
            rounds = spinRoundRepository.findAllByOrderByRoundNumberDesc(page);
        }

        String sessionFilter = hasText(sessionId) ? sessionId.trim() : null;
        return rounds.stream()
                .filter(r -> sessionFilter == null || sessionFilter.equals(r.getSessionId()))
                .flatMap(r -> r.getBets().stream().map(b -> {
                    List<String> numbers = hasText(b.getNumbersCsv())
                            ? Arrays.asList(b.getNumbersCsv().split(","))
                            : List.of();
                    BigDecimal stake = b.getStake() == null ? BigDecimal.ZERO : b.getStake();
                    BigDecimal payout = b.getPayout() == null ? BigDecimal.ZERO : b.getPayout();
                    return new BetHistoryItemDto(
                            b.getId(),
                            r.getSessionId(),
                            r.getRoundNumber(),
                            r.getPlayerUsername(),
                            b.getBetType(),
                            numbers,
                            stake,
                            payout,
                            payout.subtract(stake).setScale(2, RoundingMode.HALF_UP),
                            b.isWon(),
                            r.getWinningPocket(),
                            r.getPocketColor(),
                            b.getCreatedAt() != null ? b.getCreatedAt() : r.getCreatedAt()
                    );
                }))
                .limit(safeLimit)
                .toList();
    }

    private TableConfig getOrCreateConfig() {
        return tableConfigRepository.findById(TableConfig.SINGLETON_ID).orElseGet(() -> {
            TableConfig tc = new TableConfig();
            tc.setId(TableConfig.SINGLETON_ID);
            String seed = rng.generateServerSeed();
            tc.setCurrentServerSeed(seed);
            tc.setCurrentServerSeedHash(rng.sha256(seed));
            return tableConfigRepository.save(tc);
        });
    }

    private TableConfig getOrCreateConfigForUpdate() {
        return getOrCreateConfig();
    }

    public static TableConfigDto toConfigDto(TableConfig config) {
        return new TableConfigDto(
                config.getTableName(),
                config.getMinBet(),
                config.getMaxBet(),
                config.getMaxStraightBet(),
                config.isTableOpen(),
                config.isProvablyFairEnabled()
        );
    }

    public static PlayerDto toPlayerDto(Player p) {
        return new PlayerDto(
                p.getId(),
                p.getUsername(),
                p.getDisplayName(),
                p.getBalance(),
                p.getTotalWagered(),
                p.getTotalWon(),
                p.getStatus()
        );
    }

    private static boolean hasText(String s) {
        return s != null && !s.isBlank();
    }

    private static String resolvePlayerKey(String username, String partnerCode) {
        String cleanUser = username == null ? "player" : username.trim().toLowerCase(Locale.ROOT);
        if (!hasText(partnerCode)) {
            return cleanUser;
        }
        return (partnerCode.trim() + "__" + cleanUser).toLowerCase(Locale.ROOT);
    }

    private static String resolveSessionId(SpinRequest request) {
        if (hasText(request.sessionId())) return request.sessionId().trim();
        if (hasText(request.extsess())) return request.extsess().trim();
        if (hasText(request.token())) return request.token().trim();
        return "sess-" + UUID.randomUUID();
    }

    private static String resolveIdempotencyKey(
            String idempotencyHeader,
            SpinRequest request,
            boolean operatorMode,
            String normalizedUser
    ) {
        if (hasText(idempotencyHeader)) {
            return "hdr:" + normalizedUser + ":" + idempotencyHeader.trim();
        }
        if (hasText(request.clientSpinId())) {
            String prefix = operatorMode ? "ops:" + request.token().trim() : "std:" + normalizedUser;
            return prefix + ":" + request.clientSpinId().trim();
        }
        return null;
    }

    private enum SettlementMode {
        SPLIT_SPIN("spin", "spin", "-1", "-2"),
        BET_WIN("bet", "win", "-bet", "-win"),
        COMBINED_SPIN("spin", "spin", "-1", "-1");

        private final String betGameType;
        private final String winGameType;
        private final String betSuffix;
        private final String winSuffix;

        SettlementMode(String betGameType, String winGameType, String betSuffix, String winSuffix) {
            this.betGameType = betGameType;
            this.winGameType = winGameType;
            this.betSuffix = betSuffix;
            this.winSuffix = winSuffix;
        }

        String betTranId(String gid, String roundId) {
            return gid + "-" + roundId + betSuffix;
        }

        String winTranId(String gid, String roundId) {
            return gid + "-" + roundId + winSuffix;
        }

        static SettlementMode fromConfig(String raw) {
            String normalized = raw == null ? "" : raw.trim().toLowerCase(Locale.ROOT);
            return switch (normalized) {
                case "bet_win" -> BET_WIN;
                case "spin", "combined_spin" -> COMBINED_SPIN;
                default -> SPLIT_SPIN;
            };
        }
    }

    private BigDecimal computeBetsPayout(List<ValidatedBet> validatedBets, String pocket) {
        BigDecimal total = BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        for (ValidatedBet vb : validatedBets) {
            if (vb.numbers().contains(pocket)) {
                BigDecimal payout = vb.stake()
                        .multiply(BigDecimal.valueOf(vb.betType().getPayoutMultiplier() + 1L))
                        .setScale(2, RoundingMode.HALF_UP);
                total = total.add(payout);
            }
        }
        return total;
    }

    private int applyHouseProfitControlIfNeeded(
            int naturalWheelIndex,
            List<ValidatedBet> validatedBets,
            BigDecimal totalStake,
            BigDecimal naturalPayout,
            TableConfig config
    ) {
        BigDecimal maxSpinPayoutLimit = config.getMaxSpinPayoutLimit() != null
                ? config.getMaxSpinPayoutLimit()
                : BigDecimal.ZERO;
        boolean exceedsPayoutLimit = maxSpinPayoutLimit.compareTo(BigDecimal.ZERO) > 0
                && naturalPayout.compareTo(maxSpinPayoutLimit) > 0;

        BigDecimal targetMarginPercent = config.getTargetHouseProfitPercent() != null
                ? config.getTargetHouseProfitPercent()
                : (config.getHouseProfitMode() != null
                    ? config.getHouseProfitMode().getDefaultTargetProfitPercent()
                    : BigDecimal.ZERO);

        BigDecimal histStaked = spinRoundRepository.sumTotalBetAmount();
        BigDecimal histProfit = spinRoundRepository.sumNetHouseProfit();
        BigDecimal projectedStaked = histStaked.add(totalStake);
        BigDecimal projectedProfit = histProfit.add(totalStake.subtract(naturalPayout));

        boolean belowTargetMargin = false;
        if (targetMarginPercent.compareTo(BigDecimal.ZERO) > 0
                && projectedStaked.compareTo(BigDecimal.ZERO) > 0
                && naturalPayout.compareTo(totalStake) > 0) {
            BigDecimal projectedMargin = projectedProfit
                    .multiply(BigDecimal.valueOf(100))
                    .divide(projectedStaked, 4, RoundingMode.HALF_UP);
            belowTargetMargin = projectedMargin.compareTo(targetMarginPercent) < 0;
        }

        if (!exceedsPayoutLimit && !belowTargetMargin) {
            return naturalWheelIndex;
        }

        BigDecimal maxAllowedByMargin = null;
        if (belowTargetMargin && projectedStaked.compareTo(BigDecimal.ZERO) > 0) {
            BigDecimal requiredCumulativeProfit = projectedStaked
                    .multiply(targetMarginPercent)
                    .divide(BigDecimal.valueOf(100), 4, RoundingMode.HALF_UP);
            maxAllowedByMargin = histProfit.add(totalStake).subtract(requiredCumulativeProfit)
                    .max(BigDecimal.ZERO);
        }

        BigDecimal cap = null;
        if (exceedsPayoutLimit) {
            cap = maxSpinPayoutLimit;
        }
        if (maxAllowedByMargin != null) {
            cap = (cap == null) ? maxAllowedByMargin : cap.min(maxAllowedByMargin);
        }

        List<Integer> compliantIndices = new ArrayList<>();
        BigDecimal minPayoutFound = null;
        List<Integer> minPayoutIndices = new ArrayList<>();

        for (int idx = 0; idx < AmericanWheel.WHEEL_ORDER.size(); idx++) {
            String pocket = AmericanWheel.WHEEL_ORDER.get(idx);
            BigDecimal payout = computeBetsPayout(validatedBets, pocket);

            if (minPayoutFound == null || payout.compareTo(minPayoutFound) < 0) {
                minPayoutFound = payout;
                minPayoutIndices.clear();
                minPayoutIndices.add(idx);
            } else if (payout.compareTo(minPayoutFound) == 0) {
                minPayoutIndices.add(idx);
            }

            if (cap == null || payout.compareTo(cap) <= 0) {
                compliantIndices.add(idx);
            }
        }

        List<Integer> pool = !compliantIndices.isEmpty() ? compliantIndices : minPayoutIndices;
        if (pool.isEmpty()) {
            return naturalWheelIndex;
        }
        return pool.get(secureRandom.nextInt(pool.size()));
    }

    private record ValidatedBet(BetType betType, List<String> numbers, BigDecimal stake) {}
}

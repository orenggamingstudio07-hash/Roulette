package com.casino.roulette.service;

import com.casino.roulette.domain.*;
import com.casino.roulette.dto.GameDtos.*;
import com.casino.roulette.engine.AmericanWheel;
import com.casino.roulette.engine.ProvablyFairRng;
import com.casino.roulette.repository.PlayerRepository;
import com.casino.roulette.repository.SpinRoundRepository;
import com.casino.roulette.repository.TableConfigRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Duration;
import java.time.Instant;
import java.util.*;

@Service
public class GameService {

    private static final long BETTING_MS = 15_000L;
    private static final long SPIN_MS = 11_500L;
    private static final long RESULT_MS = 5_500L;
    private static final int MAX_PENDING_INTENTS = 5_000;

    private final PlayerRepository playerRepository;
    private final TableConfigRepository tableConfigRepository;
    private final SpinRoundRepository spinRoundRepository;
    private final ProvablyFairRng rng;
    private final OperationsWalletClient operationsWalletClient;
    private final boolean splitBetWinSettlement;
    private final String providerCode;
    private final String providerGameCode;
    private final String defaultGid;
    private final String defaultCurrency;
    private final Map<String, PendingSpinIntent> pendingOperatorSpins = Collections.synchronizedMap(
            new LinkedHashMap<>(256, 0.75f, true) {
                @Override
                protected boolean removeEldestEntry(Map.Entry<String, PendingSpinIntent> eldest) {
                    return size() > MAX_PENDING_INTENTS;
                }
            }
    );

    public GameService(
            PlayerRepository playerRepository,
            TableConfigRepository tableConfigRepository,
            SpinRoundRepository spinRoundRepository,
            ProvablyFairRng rng,
            OperationsWalletClient operationsWalletClient,
            @Value("${operations.wallet.settlement-mode:bet_win}") String settlementMode,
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
        this.splitBetWinSettlement = !"spin".equalsIgnoreCase(settlementMode == null ? "" : settlementMode.trim());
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
            playerRepository.findByUsername(playerKey).ifPresent(p -> {
                p.setBalance(refundedBalance);
                playerRepository.save(p);
            });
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
        player.setBalance(player.getBalance().add(request.amount()).setScale(2, RoundingMode.HALF_UP));
        return toPlayerDto(playerRepository.save(player));
    }

    public synchronized SpinResponse spin(SpinRequest request) {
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

        // Idempotent retry lookup for operator mode (preserves exact tranid & round outcome across 502/timeout retries)
        String idempotencyKey = (operatorMode && hasText(request.clientSpinId()))
                ? request.token().trim() + ":" + request.clientSpinId().trim()
                : null;
        PendingSpinIntent existingIntent = idempotencyKey != null ? pendingOperatorSpins.get(idempotencyKey) : null;
        if (existingIntent != null && existingIntent.completedResponse() != null) {
            return existingIntent.completedResponse();
        }

        // Provably fair spin execution (reuses frozen intent on transient retry)
        String serverSeed = existingIntent != null ? existingIntent.serverSeed() : config.getCurrentServerSeed();
        String serverSeedHash = existingIntent != null ? existingIntent.serverSeedHash() : config.getCurrentServerSeedHash();
        long nonce = existingIntent != null ? existingIntent.nonce() : config.getNextNonce();
        String clientSeed = (request.clientSeed() == null || request.clientSeed().isBlank())
                ? "monte-carlo-default"
                : request.clientSeed().trim();

        int wheelIndex = existingIntent != null
                ? existingIntent.wheelIndex()
                : rng.derivePocketIndex(serverSeed, clientSeed, nonce);
        String winningPocket = AmericanWheel.getPocketAt(wheelIndex);
        PocketColor pocketColor = AmericanWheel.getColor(winningPocket);

        // Settle bets
        BigDecimal totalPayout = BigDecimal.ZERO;
        List<BetSettlement> settlements = new ArrayList<>(validatedBets.size());

        long nextRoundNum = existingIntent != null
                ? existingIntent.roundNumber()
                : spinRoundRepository.findMaxRoundNumber() + 1;
        String roundId = existingIntent != null ? existingIntent.roundId() : "rnd" + nextRoundNum;
        String effectiveGid = hasText(request.gid()) ? request.gid().trim() : defaultGid;
        String tranId = existingIntent != null ? existingIntent.tranId() : effectiveGid + "-" + roundId + "-1";
        String sessionId = existingIntent != null ? existingIntent.sessionId() : resolveSessionId(request);

        if (idempotencyKey != null && existingIntent == null) {
            existingIntent = new PendingSpinIntent(
                    nextRoundNum, roundId, tranId, sessionId, serverSeed, serverSeedHash, nonce, wheelIndex, false, null, null
            );
            pendingOperatorSpins.put(idempotencyKey, existingIntent);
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

        // Settle via Operations credit-transfer (2052) before persisting or revealing outcome
        BigDecimal updatedBalance = operatorMode
                ? settleOperatorWallet(
                        request,
                        player,
                        effectiveGid,
                        roundId,
                        tranId,
                        totalStake,
                        totalPayout,
                        idempotencyKey,
                        existingIntent
                )
                : player.getBalance().subtract(totalStake).add(totalPayout).setScale(2, RoundingMode.HALF_UP);

        try {
            round = spinRoundRepository.save(round);

            // Update player bankroll mirror with authoritative balance
            player.setBalance(updatedBalance);
            player.setTotalWagered(player.getTotalWagered().add(totalStake));
            player.setTotalWon(player.getTotalWon().add(totalPayout));
            playerRepository.save(player);

            // Rotate server seed & record spin timestamp for refresh-proof table clock
            String nextServerSeed = rng.generateServerSeed();
            String nextServerSeedHash = rng.sha256(nextServerSeed);
            long nextNonce = nonce + 1;
            config.setCurrentServerSeed(nextServerSeed);
            config.setCurrentServerSeedHash(nextServerSeedHash);
            config.setNextNonce(nextNonce);
            config.setSpinStartedAt(Instant.now());
            config.setActiveRoundNumber(nextRoundNum);
            config.setLastSpinRoundId(round.getId());
            config.setUpdatedAt(Instant.now());
            tableConfigRepository.save(config);

            SpinResponse spinResponse = new SpinResponse(
                    nextRoundNum,
                    winningPocket,
                    wheelIndex,
                    pocketColor,
                    totalStake,
                    totalPayout,
                    totalPayout.subtract(totalStake).setScale(2, RoundingMode.HALF_UP),
                    updatedBalance,
                    settlements,
                    serverSeed,
                    serverSeedHash,
                    clientSeed,
                    nonce,
                    nextServerSeedHash,
                    nextNonce,
                    round.getCreatedAt()
            );
            if (idempotencyKey != null) {
                pendingOperatorSpins.put(idempotencyKey, new PendingSpinIntent(
                        nextRoundNum, roundId, tranId, sessionId, serverSeed, serverSeedHash, nonce, wheelIndex, true, updatedBalance, spinResponse
                ));
            }
            return spinResponse;
        } catch (RuntimeException persistenceEx) {
            if (operatorMode) {
                tryRefundBet(request, effectiveGid, totalStake, roundId, player);
                if (idempotencyKey != null) pendingOperatorSpins.remove(idempotencyKey);
            }
            throw persistenceEx;
        }
    }

    private BigDecimal settleOperatorWallet(
            SpinRequest request,
            Player player,
            String effectiveGid,
            String roundId,
            String tranId,
            BigDecimal totalStake,
            BigDecimal totalPayout,
            String idempotencyKey,
            PendingSpinIntent existingIntent
    ) {
        String token = request.token().trim();
        String partnerCode = request.partnerCode().trim();

        if (!splitBetWinSettlement) {
            try {
                return operationsWalletClient.creditTransfer(
                        token,
                        partnerCode,
                        request.userId(),
                        effectiveGid,
                        totalStake,
                        totalPayout,
                        "spin",
                        tranId,
                        1,
                        roundId
                );
            } catch (OperationsWalletClient.WalletBusinessRefusalException | OperationsWalletClient.WalletSessionExpiredException ex) {
                if (idempotencyKey != null) pendingOperatorSpins.remove(idempotencyKey);
                throw ex;
            }
        }

        // Split bet/win settlement: separate single-document 'bet' (bet > 0, win = 0) and 'win' (bet = 0, win > 0)
        BigDecimal balanceAfterBet;
        if (existingIntent != null && existingIntent.betSettled() && existingIntent.betSettledBalance() != null) {
            balanceAfterBet = existingIntent.betSettledBalance();
        } else {
            String betTranId = effectiveGid + "-" + roundId + "-bet";
            try {
                balanceAfterBet = operationsWalletClient.creditTransfer(
                        token,
                        partnerCode,
                        request.userId(),
                        effectiveGid,
                        totalStake,
                        BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP),
                        "bet",
                        betTranId,
                        1,
                        roundId
                );
            } catch (OperationsWalletClient.WalletBusinessRefusalException | OperationsWalletClient.WalletSessionExpiredException ex) {
                if (idempotencyKey != null) pendingOperatorSpins.remove(idempotencyKey);
                throw ex;
            }

            if (idempotencyKey != null && existingIntent != null) {
                pendingOperatorSpins.put(idempotencyKey, new PendingSpinIntent(
                        existingIntent.roundNumber(),
                        existingIntent.roundId(),
                        existingIntent.tranId(),
                        existingIntent.sessionId(),
                        existingIntent.serverSeed(),
                        existingIntent.serverSeedHash(),
                        existingIntent.nonce(),
                        existingIntent.wheelIndex(),
                        true,
                        balanceAfterBet,
                        null
                ));
            }
        }

        if (totalPayout.compareTo(BigDecimal.ZERO) <= 0) {
            return balanceAfterBet;
        }

        String winTranId = effectiveGid + "-" + roundId + "-win";
        try {
            return operationsWalletClient.creditTransfer(
                    token,
                    partnerCode,
                    request.userId(),
                    effectiveGid,
                    BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP),
                    totalPayout,
                    "win",
                    winTranId,
                    1,
                    roundId
            );
        } catch (OperationsWalletClient.WalletTransientException transientEx) {
            // Keep intent with betSettled=true so client retry only retries the win credit
            throw transientEx;
        } catch (RuntimeException winEx) {
            tryRefundBet(request, effectiveGid, totalStake, roundId, player);
            if (idempotencyKey != null) pendingOperatorSpins.remove(idempotencyKey);
            throw winEx;
        }
    }

    private void tryRefundBet(
            SpinRequest request,
            String effectiveGid,
            BigDecimal totalStake,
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
            player.setBalance(refundedBalance);
            playerRepository.save(player);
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

    private record ValidatedBet(BetType betType, List<String> numbers, BigDecimal stake) {}

    private record PendingSpinIntent(
            long roundNumber,
            String roundId,
            String tranId,
            String sessionId,
            String serverSeed,
            String serverSeedHash,
            long nonce,
            int wheelIndex,
            boolean betSettled,
            BigDecimal betSettledBalance,
            SpinResponse completedResponse
    ) {}
}

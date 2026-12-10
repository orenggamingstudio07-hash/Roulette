package com.casino.roulette.service;

import com.casino.roulette.domain.BetRecord;
import com.casino.roulette.domain.BetType;
import com.casino.roulette.domain.HouseProfitMode;
import com.casino.roulette.domain.Player;
import com.casino.roulette.domain.PlayerStatus;
import com.casino.roulette.domain.SpinRound;
import com.casino.roulette.domain.TableConfig;
import com.casino.roulette.domain.WalletLedger;
import com.casino.roulette.dto.AdminDtos.*;
import com.casino.roulette.dto.GameDtos.PlayerDto;
import com.casino.roulette.dto.GameDtos.TableConfigDto;
import com.casino.roulette.engine.AmericanWheel;
import com.casino.roulette.repository.PlayerRepository;
import com.casino.roulette.repository.SpinRoundRepository;
import com.casino.roulette.repository.TableConfigRepository;
import com.casino.roulette.repository.WalletLedgerRepository;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.util.*;
import java.util.regex.Pattern;

@Service
public class AdminService {

    private final SpinRoundRepository spinRoundRepository;
    private final PlayerRepository playerRepository;
    private final TableConfigRepository tableConfigRepository;
    private final WalletLedgerRepository walletLedgerRepository;
    private final WalletService walletService;
    private final MongoTemplate mongoTemplate;

    public AdminService(
            SpinRoundRepository spinRoundRepository,
            PlayerRepository playerRepository,
            TableConfigRepository tableConfigRepository,
            WalletLedgerRepository walletLedgerRepository,
            WalletService walletService,
            MongoTemplate mongoTemplate
    ) {
        this.spinRoundRepository = spinRoundRepository;
        this.playerRepository = playerRepository;
        this.tableConfigRepository = tableConfigRepository;
        this.walletLedgerRepository = walletLedgerRepository;
        this.walletService = walletService;
        this.mongoTemplate = mongoTemplate;
    }

    public DashboardStatsResponse getDashboardStats() {
        long totalSpins = spinRoundRepository.count();
        BigDecimal totalWagered = spinRoundRepository.sumTotalBetAmount();
        BigDecimal totalPayouts = spinRoundRepository.sumTotalPayoutAmount();
        BigDecimal netGgr = spinRoundRepository.sumNetHouseProfit();

        double actualRtp = 0.0;
        double actualHouseEdge = 0.0;
        if (totalWagered.compareTo(BigDecimal.ZERO) > 0) {
            actualRtp = totalPayouts
                    .multiply(BigDecimal.valueOf(100))
                    .divide(totalWagered, 2, RoundingMode.HALF_UP)
                    .doubleValue();
            actualHouseEdge = netGgr
                    .multiply(BigDecimal.valueOf(100))
                    .divide(totalWagered, 2, RoundingMode.HALF_UP)
                    .doubleValue();
        }

        BigDecimal avgBetPerSpin = totalSpins > 0
                ? totalWagered.divide(BigDecimal.valueOf(totalSpins), 2, RoundingMode.HALF_UP)
                : BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        BigDecimal avgPayoutPerSpin = totalSpins > 0
                ? totalPayouts.divide(BigDecimal.valueOf(totalSpins), 2, RoundingMode.HALF_UP)
                : BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);

        List<Player> players = playerRepository.findAll();
        long activePlayers = players.stream().filter(p -> p.getStatus() == PlayerStatus.ACTIVE).count();
        long suspendedPlayers = players.size() - activePlayers;

        List<PlayerDto> topPlayers = players.stream()
                .sorted(Comparator.comparing(
                        (Player p) -> p.getTotalWagered() != null ? p.getTotalWagered() : BigDecimal.ZERO
                ).reversed())
                .limit(10)
                .map(GameService::toPlayerDto)
                .toList();

        List<SpinRound> allRounds = spinRoundRepository.findAllByOrderByRoundNumberDesc(PageRequest.of(0, 200));
        Map<String, Long> colorCounts = new LinkedHashMap<>();
        colorCounts.put("RED", 0L);
        colorCounts.put("BLACK", 0L);
        colorCounts.put("GREEN", 0L);

        Map<String, Long> pocketCounts = new LinkedHashMap<>();
        for (String p : AmericanWheel.WHEEL_ORDER) {
            pocketCounts.put(p, 0L);
        }

        long winningSpins = 0L;
        long losingSpins = 0L;
        BigDecimal biggestWinPayout = BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        Map<BetType, BetAccumulator> betAccumulators = new EnumMap<>(BetType.class);

        for (SpinRound r : allRounds) {
            if (r.getPocketColor() != null) {
                colorCounts.merge(r.getPocketColor().name(), 1L, Long::sum);
            }
            if (r.getWinningPocket() != null) {
                pocketCounts.merge(r.getWinningPocket(), 1L, Long::sum);
            }
            BigDecimal roundBet = r.getTotalBetAmount() != null ? r.getTotalBetAmount() : BigDecimal.ZERO;
            BigDecimal roundPayout = r.getTotalPayoutAmount() != null ? r.getTotalPayoutAmount() : BigDecimal.ZERO;
            if (roundPayout.compareTo(BigDecimal.ZERO) > 0) {
                winningSpins++;
                if (roundPayout.compareTo(biggestWinPayout) > 0) {
                    biggestWinPayout = roundPayout.setScale(2, RoundingMode.HALF_UP);
                }
            } else if (roundBet.compareTo(BigDecimal.ZERO) > 0) {
                losingSpins++;
            }

            if (r.getBets() != null) {
                for (BetRecord bet : r.getBets()) {
                    if (bet.getBetType() == null) {
                        continue;
                    }
                    BetAccumulator acc = betAccumulators.computeIfAbsent(bet.getBetType(), k -> new BetAccumulator());
                    acc.count++;
                    if (bet.isWon()) {
                        acc.wins++;
                    }
                    if (bet.getStake() != null) {
                        acc.staked = acc.staked.add(bet.getStake());
                    }
                    if (bet.getPayout() != null) {
                        acc.paidOut = acc.paidOut.add(bet.getPayout());
                    }
                }
            }
        }

        List<BetTypeAnalyticsDto> betTypeBreakdown = betAccumulators.entrySet().stream()
                .map(entry -> {
                    BetAccumulator acc = entry.getValue();
                    BigDecimal staked = acc.staked.setScale(2, RoundingMode.HALF_UP);
                    BigDecimal paidOut = acc.paidOut.setScale(2, RoundingMode.HALF_UP);
                    BigDecimal profit = staked.subtract(paidOut).setScale(2, RoundingMode.HALF_UP);
                    double rtp = staked.compareTo(BigDecimal.ZERO) > 0
                            ? paidOut.multiply(BigDecimal.valueOf(100)).divide(staked, 2, RoundingMode.HALF_UP).doubleValue()
                            : 0.0;
                    return new BetTypeAnalyticsDto(entry.getKey(), acc.count, acc.wins, staked, paidOut, profit, rtp);
                })
                .sorted(Comparator.comparing(BetTypeAnalyticsDto::totalStaked).reversed())
                .toList();

        List<SpinRound> trendSource = new ArrayList<>(allRounds.stream().limit(60).toList());
        Collections.reverse(trendSource);
        List<ProfitTrendPointDto> profitTrend = new ArrayList<>(trendSource.size());
        BigDecimal cumStaked = BigDecimal.ZERO;
        BigDecimal cumPaid = BigDecimal.ZERO;
        BigDecimal cumProfit = BigDecimal.ZERO;
        for (SpinRound r : trendSource) {
            BigDecimal stake = r.getTotalBetAmount() != null ? r.getTotalBetAmount() : BigDecimal.ZERO;
            BigDecimal payout = r.getTotalPayoutAmount() != null ? r.getTotalPayoutAmount() : BigDecimal.ZERO;
            BigDecimal profit = r.getNetHouseProfit() != null ? r.getNetHouseProfit() : stake.subtract(payout);
            cumStaked = cumStaked.add(stake);
            cumPaid = cumPaid.add(payout);
            cumProfit = cumProfit.add(profit);
            double cumRtp = cumStaked.compareTo(BigDecimal.ZERO) > 0
                    ? cumPaid.multiply(BigDecimal.valueOf(100)).divide(cumStaked, 2, RoundingMode.HALF_UP).doubleValue()
                    : 0.0;
            profitTrend.add(new ProfitTrendPointDto(
                    r.getRoundNumber(),
                    stake.setScale(2, RoundingMode.HALF_UP),
                    payout.setScale(2, RoundingMode.HALF_UP),
                    profit.setScale(2, RoundingMode.HALF_UP),
                    cumProfit.setScale(2, RoundingMode.HALF_UP),
                    cumRtp,
                    r.getCreatedAt()
            ));
        }

        TableConfig config = tableConfigRepository.findById(TableConfig.SINGLETON_ID)
                .orElseThrow(() -> new NoSuchElementException("Table config not initialized"));

        List<RoundSummaryDto> recentRounds = allRounds.stream()
                .limit(25)
                .map(this::toRoundSummaryDto)
                .toList();

        return new DashboardStatsResponse(
                totalSpins,
                totalWagered,
                totalPayouts,
                netGgr,
                actualRtp,
                AmericanWheel.THEORETICAL_RTP_PERCENT,
                actualHouseEdge,
                activePlayers,
                suspendedPlayers,
                winningSpins,
                losingSpins,
                avgBetPerSpin,
                avgPayoutPerSpin,
                biggestWinPayout,
                toHouseProfitConfigDto(config),
                colorCounts,
                pocketCounts,
                betTypeBreakdown,
                profitTrend,
                topPlayers,
                recentRounds
        );
    }

    public List<RoundSummaryDto> getRounds(int limit) {
        int safeLimit = Math.max(1, Math.min(limit, 200));
        return spinRoundRepository.findAllByOrderByRoundNumberDesc(PageRequest.of(0, safeLimit)).stream()
                .map(this::toRoundSummaryDto)
                .toList();
    }

    public PageResponse<RoundSummaryDto> getRoundsPage(int page, int size, String search, boolean onlyGuarded) {
        int safePage = Math.max(0, page);
        int safeSize = Math.max(5, Math.min(size, 100));

        Query query = new Query();
        List<Criteria> filters = new ArrayList<>();
        if (onlyGuarded) {
            filters.add(Criteria.where("profitAdjusted").is(true));
        }
        if (search != null && !search.isBlank()) {
            String trimmed = search.trim();
            String escaped = Pattern.quote(trimmed);
            List<Criteria> searchOrs = new ArrayList<>();
            searchOrs.add(Criteria.where("playerUsername").regex(escaped, "i"));
            searchOrs.add(Criteria.where("sessionId").regex(escaped, "i"));
            searchOrs.add(Criteria.where("_id").regex(escaped, "i"));
            searchOrs.add(Criteria.where("winningPocket").is(trimmed));
            try {
                searchOrs.add(Criteria.where("roundNumber").is(Long.parseLong(trimmed)));
            } catch (NumberFormatException ignored) {
                // Non-numeric search terms only match text fields.
            }
            filters.add(new Criteria().orOperator(searchOrs));
        }
        if (!filters.isEmpty()) {
            query.addCriteria(new Criteria().andOperator(filters));
        }

        long total = mongoTemplate.count(query, SpinRound.class);
        query.with(Sort.by(Sort.Direction.DESC, "roundNumber"))
                .with(PageRequest.of(safePage, safeSize));
        List<RoundSummaryDto> items = mongoTemplate.find(query, SpinRound.class).stream()
                .map(this::toRoundSummaryDto)
                .toList();

        return toPageResponse(items, safePage, safeSize, total);
    }

    public List<PlayerDto> getPlayers() {
        return playerRepository.findAll().stream()
                .sorted(Comparator.comparing(Player::getCreatedAt))
                .map(GameService::toPlayerDto)
                .toList();
    }

    public PlayerDto updatePlayer(String playerId, PlayerUpdateRequest req) {
        Player player = playerRepository.findById(playerId)
                .orElseThrow(() -> new NoSuchElementException("Player not found: " + playerId));

        if (req.balanceDelta() != null && req.balanceDelta().compareTo(BigDecimal.ZERO) != 0) {
            BigDecimal next = player.getBalance().add(req.balanceDelta()).setScale(2, RoundingMode.HALF_UP);
            if (next.compareTo(BigDecimal.ZERO) < 0) {
                throw new IllegalArgumentException("Resulting player balance cannot be negative");
            }
            player = walletService.syncAuthoritativeBalance(
                    player,
                    next,
                    BigDecimal.ZERO,
                    BigDecimal.ZERO,
                    "ADMIN_ADJUST",
                    0L,
                    "admin-adjust",
                    "admin-" + Instant.now().toEpochMilli()
            );
        }
        if (req.status() != null && req.status() != player.getStatus()) {
            player.setStatus(req.status());
            player = playerRepository.save(player);
        }

        return GameService.toPlayerDto(player);
    }

    public TableConfigDto getTableConfig() {
        TableConfig config = tableConfigRepository.findById(TableConfig.SINGLETON_ID)
                .orElseThrow(() -> new NoSuchElementException("Table config not initialized"));
        return GameService.toConfigDto(config);
    }

    public TableConfigDto updateTableConfig(TableConfigUpdateRequest req) {
        if (req.minBet().compareTo(req.maxBet()) > 0) {
            throw new IllegalArgumentException("Minimum bet cannot exceed maximum bet");
        }
        if (req.maxStraightBet().compareTo(req.maxBet()) > 0) {
            throw new IllegalArgumentException("Max straight-up bet cannot exceed table max bet");
        }

        TableConfig config = tableConfigRepository.findById(TableConfig.SINGLETON_ID)
                .orElseThrow(() -> new NoSuchElementException("Table config not initialized"));
        config.setTableName(req.tableName().trim());
        config.setMinBet(req.minBet().setScale(2, RoundingMode.HALF_UP));
        config.setMaxBet(req.maxBet().setScale(2, RoundingMode.HALF_UP));
        config.setMaxStraightBet(req.maxStraightBet().setScale(2, RoundingMode.HALF_UP));
        config.setTableOpen(req.tableOpen());
        config.setProvablyFairEnabled(req.provablyFairEnabled());
        config.setUpdatedAt(Instant.now());

        return GameService.toConfigDto(tableConfigRepository.save(config));
    }

    public HouseProfitConfigDto getHouseProfitConfig() {
        TableConfig config = tableConfigRepository.findById(TableConfig.SINGLETON_ID)
                .orElseThrow(() -> new NoSuchElementException("Table config not initialized"));
        return toHouseProfitConfigDto(config);
    }

    public HouseProfitConfigDto updateHouseProfitConfig(HouseProfitUpdateRequest req) {
        TableConfig config = tableConfigRepository.findById(TableConfig.SINGLETON_ID)
                .orElseThrow(() -> new NoSuchElementException("Table config not initialized"));
        config.setHouseProfitControlEnabled(req.houseProfitControlEnabled());
        config.setHouseProfitMode(req.houseProfitMode());
        config.setTargetHouseProfitPercent(req.targetHouseProfitPercent().setScale(2, RoundingMode.HALF_UP));
        config.setMaxSpinPayoutLimit(req.maxSpinPayoutLimit().setScale(2, RoundingMode.HALF_UP));
        config.setUpdatedAt(Instant.now());
        return toHouseProfitConfigDto(tableConfigRepository.save(config));
    }

    public List<WalletLedgerDto> getLedgers(String username, String entryType, int limit) {
        int safeLimit = Math.max(1, Math.min(limit, 250));
        PageRequest page = PageRequest.of(0, safeLimit);
        boolean hasUser = username != null && !username.isBlank();
        boolean hasType = entryType != null && !entryType.isBlank() && !"ALL".equalsIgnoreCase(entryType.trim());

        List<WalletLedger> ledgers;
        if (hasUser && hasType) {
            ledgers = walletLedgerRepository.findByPlayerUsernameAndEntryTypeOrderByCreatedAtDesc(
                    username.trim(), entryType.trim().toUpperCase(), page);
        } else if (hasUser) {
            ledgers = walletLedgerRepository.findByPlayerUsernameOrderByCreatedAtDesc(username.trim(), page);
        } else if (hasType) {
            ledgers = walletLedgerRepository.findByEntryTypeOrderByCreatedAtDesc(entryType.trim().toUpperCase(), page);
        } else {
            ledgers = walletLedgerRepository.findAllByOrderByCreatedAtDesc(page);
        }

        return ledgers.stream()
                .map(this::toLedgerDto)
                .toList();
    }

    public PageResponse<WalletLedgerDto> getLedgersPage(int page, int size, String username, String entryType) {
        int safePage = Math.max(0, page);
        int safeSize = Math.max(5, Math.min(size, 100));

        Query query = new Query();
        List<Criteria> filters = new ArrayList<>();
        if (username != null && !username.isBlank()) {
            filters.add(Criteria.where("playerUsername").regex(Pattern.quote(username.trim()), "i"));
        }
        if (entryType != null && !entryType.isBlank() && !"ALL".equalsIgnoreCase(entryType.trim())) {
            filters.add(Criteria.where("entryType").is(entryType.trim().toUpperCase()));
        }
        if (!filters.isEmpty()) {
            query.addCriteria(new Criteria().andOperator(filters));
        }

        long total = mongoTemplate.count(query, WalletLedger.class);
        query.with(Sort.by(Sort.Direction.DESC, "createdAt"))
                .with(PageRequest.of(safePage, safeSize));
        List<WalletLedgerDto> items = mongoTemplate.find(query, WalletLedger.class).stream()
                .map(this::toLedgerDto)
                .toList();

        return toPageResponse(items, safePage, safeSize, total);
    }

    private WalletLedgerDto toLedgerDto(WalletLedger l) {
        return new WalletLedgerDto(
                l.getId(),
                l.getPlayerUsername(),
                l.getRoundNumber(),
                l.getRoundId(),
                l.getEntryType(),
                l.getAmount(),
                l.getBalanceBefore(),
                l.getBalanceAfter(),
                l.getTranId(),
                l.getCreatedAt()
        );
    }

    private <T> PageResponse<T> toPageResponse(List<T> items, int page, int size, long total) {
        int totalPages = total == 0 ? 1 : (int) Math.ceil((double) total / size);
        return new PageResponse<>(items, page, size, total, totalPages);
    }

    private HouseProfitConfigDto toHouseProfitConfigDto(TableConfig config) {
        HouseProfitMode mode = config.getHouseProfitMode() != null
                ? config.getHouseProfitMode()
                : HouseProfitMode.STANDARD_FAIR;
        BigDecimal target = config.getTargetHouseProfitPercent() != null
                ? config.getTargetHouseProfitPercent()
                : mode.getDefaultTargetProfitPercent();
        BigDecimal maxPayout = config.getMaxSpinPayoutLimit() != null
                ? config.getMaxSpinPayoutLimit()
                : BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        return new HouseProfitConfigDto(config.isHouseProfitControlEnabled(), mode, target, maxPayout);
    }

    private RoundSummaryDto toRoundSummaryDto(SpinRound r) {
        List<BetDetailDto> betDtos = r.getBets().stream()
                .map(b -> new BetDetailDto(
                        b.getId(),
                        b.getBetType(),
                        b.getNumbersCsv(),
                        b.getStake(),
                        b.getPayout(),
                        b.isWon()
                ))
                .toList();

        return new RoundSummaryDto(
                r.getId(),
                r.getRoundNumber(),
                r.getPlayerUsername(),
                r.getSessionId(),
                r.getWinningPocket(),
                r.getPocketColor(),
                r.getTotalBetAmount(),
                r.getTotalPayoutAmount(),
                r.getNetHouseProfit(),
                r.getHouseProfitMode() != null ? r.getHouseProfitMode() : HouseProfitMode.STANDARD_FAIR.name(),
                r.isProfitAdjusted(),
                r.getServerSeed(),
                r.getServerSeedHash(),
                r.getClientSeed(),
                r.getNonce(),
                r.getCreatedAt(),
                betDtos
        );
    }

    private static final class BetAccumulator {
        long count;
        long wins;
        BigDecimal staked = BigDecimal.ZERO;
        BigDecimal paidOut = BigDecimal.ZERO;
    }
}

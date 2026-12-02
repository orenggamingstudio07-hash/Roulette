package com.casino.roulette.service;

import com.casino.roulette.domain.Player;
import com.casino.roulette.domain.PlayerStatus;
import com.casino.roulette.domain.SpinRound;
import com.casino.roulette.domain.TableConfig;
import com.casino.roulette.dto.AdminDtos.*;
import com.casino.roulette.dto.GameDtos.PlayerDto;
import com.casino.roulette.dto.GameDtos.TableConfigDto;
import com.casino.roulette.engine.AmericanWheel;
import com.casino.roulette.repository.PlayerRepository;
import com.casino.roulette.repository.SpinRoundRepository;
import com.casino.roulette.repository.TableConfigRepository;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.util.*;

@Service
public class AdminService {

    private final SpinRoundRepository spinRoundRepository;
    private final PlayerRepository playerRepository;
    private final TableConfigRepository tableConfigRepository;

    public AdminService(
            SpinRoundRepository spinRoundRepository,
            PlayerRepository playerRepository,
            TableConfigRepository tableConfigRepository
    ) {
        this.spinRoundRepository = spinRoundRepository;
        this.playerRepository = playerRepository;
        this.tableConfigRepository = tableConfigRepository;
    }

    @Transactional(readOnly = true)
    public DashboardStatsResponse getDashboardStats() {
        long totalSpins = spinRoundRepository.count();
        BigDecimal totalWagered = spinRoundRepository.sumTotalBetAmount();
        BigDecimal totalPayouts = spinRoundRepository.sumTotalPayoutAmount();
        BigDecimal netGgr = spinRoundRepository.sumNetHouseProfit();

        double actualRtp = 0.0;
        if (totalWagered.compareTo(BigDecimal.ZERO) > 0) {
            actualRtp = totalPayouts
                    .multiply(BigDecimal.valueOf(100))
                    .divide(totalWagered, 2, RoundingMode.HALF_UP)
                    .doubleValue();
        }

        List<Player> players = playerRepository.findAll();
        long activePlayers = players.stream().filter(p -> p.getStatus() == PlayerStatus.ACTIVE).count();
        long suspendedPlayers = players.size() - activePlayers;

        List<SpinRound> allRounds = spinRoundRepository.findAllByOrderByRoundNumberDesc(PageRequest.of(0, 200));
        Map<String, Long> colorCounts = new LinkedHashMap<>();
        colorCounts.put("RED", 0L);
        colorCounts.put("BLACK", 0L);
        colorCounts.put("GREEN", 0L);

        Map<String, Long> pocketCounts = new LinkedHashMap<>();
        for (String p : AmericanWheel.WHEEL_ORDER) {
            pocketCounts.put(p, 0L);
        }

        for (SpinRound r : allRounds) {
            colorCounts.merge(r.getPocketColor().name(), 1L, Long::sum);
            pocketCounts.merge(r.getWinningPocket(), 1L, Long::sum);
        }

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
                activePlayers,
                suspendedPlayers,
                colorCounts,
                pocketCounts,
                recentRounds
        );
    }

    @Transactional(readOnly = true)
    public List<RoundSummaryDto> getRounds(int limit) {
        int safeLimit = Math.max(1, Math.min(limit, 200));
        return spinRoundRepository.findAllByOrderByRoundNumberDesc(PageRequest.of(0, safeLimit)).stream()
                .map(this::toRoundSummaryDto)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<PlayerDto> getPlayers() {
        return playerRepository.findAll().stream()
                .sorted(Comparator.comparing(Player::getId))
                .map(GameService::toPlayerDto)
                .toList();
    }

    @Transactional
    public PlayerDto updatePlayer(Long playerId, PlayerUpdateRequest req) {
        Player player = playerRepository.findById(playerId)
                .orElseThrow(() -> new NoSuchElementException("Player not found: " + playerId));

        if (req.balanceDelta() != null) {
            BigDecimal next = player.getBalance().add(req.balanceDelta()).setScale(2, RoundingMode.HALF_UP);
            if (next.compareTo(BigDecimal.ZERO) < 0) {
                throw new IllegalArgumentException("Resulting player balance cannot be negative");
            }
            player.setBalance(next);
        }
        if (req.status() != null) {
            player.setStatus(req.status());
        }

        return GameService.toPlayerDto(playerRepository.save(player));
    }

    @Transactional(readOnly = true)
    public TableConfigDto getTableConfig() {
        TableConfig config = tableConfigRepository.findById(1L)
                .orElseThrow(() -> new NoSuchElementException("Table config not initialized"));
        return GameService.toConfigDto(config);
    }

    @Transactional
    public TableConfigDto updateTableConfig(TableConfigUpdateRequest req) {
        if (req.minBet().compareTo(req.maxBet()) > 0) {
            throw new IllegalArgumentException("Minimum bet cannot exceed maximum bet");
        }
        if (req.maxStraightBet().compareTo(req.maxBet()) > 0) {
            throw new IllegalArgumentException("Max straight-up bet cannot exceed table max bet");
        }

        TableConfig config = tableConfigRepository.findById(1L)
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
                r.getPlayer().getUsername(),
                r.getWinningPocket(),
                r.getPocketColor(),
                r.getTotalBetAmount(),
                r.getTotalPayoutAmount(),
                r.getNetHouseProfit(),
                r.getServerSeed(),
                r.getServerSeedHash(),
                r.getClientSeed(),
                r.getNonce(),
                r.getCreatedAt(),
                betDtos
        );
    }
}

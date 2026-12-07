package com.casino.roulette.config;

import com.casino.roulette.domain.*;
import com.casino.roulette.engine.AmericanWheel;
import com.casino.roulette.engine.ProvablyFairRng;
import com.casino.roulette.repository.PlayerRepository;
import com.casino.roulette.repository.SpinRoundRepository;
import com.casino.roulette.repository.TableConfigRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;

@Component
public class DataSeeder implements CommandLineRunner {

    private final TableConfigRepository tableConfigRepository;
    private final PlayerRepository playerRepository;
    private final SpinRoundRepository spinRoundRepository;
    private final ProvablyFairRng rng;
    private final boolean opsEnabled;

    public DataSeeder(
            TableConfigRepository tableConfigRepository,
            PlayerRepository playerRepository,
            SpinRoundRepository spinRoundRepository,
            ProvablyFairRng rng,
            @Value("${operations.wallet.enabled:false}") boolean opsEnabled
    ) {
        this.tableConfigRepository = tableConfigRepository;
        this.playerRepository = playerRepository;
        this.spinRoundRepository = spinRoundRepository;
        this.rng = rng;
        this.opsEnabled = opsEnabled;
    }

    @Override
    public void run(String... args) {
        if (tableConfigRepository.count() == 0) {
            TableConfig config = new TableConfig();
            config.setId(TableConfig.SINGLETON_ID);
            config.setTableName("Monte Carlo VIP American Roulette");
            config.setMinBet(new BigDecimal("1.00"));
            config.setMaxBet(new BigDecimal("5000.00"));
            config.setMaxStraightBet(new BigDecimal("500.00"));
            config.setTableOpen(true);
            config.setProvablyFairEnabled(true);
            String seed = rng.generateServerSeed();
            config.setCurrentServerSeed(seed);
            config.setCurrentServerSeedHash(rng.sha256(seed));
            config.setNextNonce(16L);
            config.setBettingStartedAt(Instant.now());
            config.setActiveRoundNumber(16L);
            tableConfigRepository.save(config);
        }

        if (!opsEnabled && playerRepository.count() == 0) {
            Player vip = createPlayer("vip_player", "Monte Carlo VIP", "10000.00", "2450.00", "2280.00");
            Player highRoller = createPlayer("alex_mercer", "Alex Mercer", "25000.00", "8200.00", "7650.00");
            Player guest = createPlayer("elena_v", "Elena Vance", "5000.00", "1100.00", "980.00");
            List<Player> players = playerRepository.saveAll(List.of(vip, highRoller, guest));

            // Seed 15 realistic historical rounds for immediate charts & marquee
            for (int i = 1; i <= 15; i++) {
                String serverSeed = rng.generateServerSeed();
                String hash = rng.sha256(serverSeed);
                String clientSeed = "seed-session-" + i;
                int wheelIdx = rng.derivePocketIndex(serverSeed, clientSeed, i);
                String pocket = AmericanWheel.getPocketAt(wheelIdx);
                PocketColor color = AmericanWheel.getColor(pocket);

                Player p = players.get((i - 1) % players.size());
                BigDecimal stake = new BigDecimal((i % 3 + 1) * 50 + ".00");
                boolean hitRed = color == PocketColor.RED;
                BigDecimal payout = hitRed ? stake.multiply(BigDecimal.valueOf(2)) : BigDecimal.ZERO;

                SpinRound round = new SpinRound();
                round.setRoundNumber(i);
                round.setWinningPocket(pocket);
                round.setWheelIndex(wheelIdx);
                round.setPocketColor(color);
                round.setTotalBetAmount(stake);
                round.setTotalPayoutAmount(payout);
                round.setNetHouseProfit(stake.subtract(payout));
                round.setServerSeed(serverSeed);
                round.setServerSeedHash(hash);
                round.setClientSeed(clientSeed);
                round.setNonce(i);
                round.setPlayerId(p.getId());
                round.setPlayerUsername(p.getUsername());
                round.setCreatedAt(Instant.now().minus(16L - i, ChronoUnit.MINUTES));

                BetRecord bet = new BetRecord();
                bet.setBetType(BetType.RED);
                bet.setNumbersCsv(String.join(",", AmericanWheel.RED_NUMBERS));
                bet.setStake(stake);
                bet.setPayout(payout);
                bet.setWon(hitRed);
                round.addBet(bet);

                spinRoundRepository.save(round);
            }
        }
    }

    private Player createPlayer(String username, String displayName, String balance, String wagered, String won) {
        Player p = new Player();
        p.setUsername(username);
        p.setDisplayName(displayName);
        p.setBalance(new BigDecimal(balance));
        p.setTotalWagered(new BigDecimal(wagered));
        p.setTotalWon(new BigDecimal(won));
        p.setStatus(PlayerStatus.ACTIVE);
        return p;
    }
}

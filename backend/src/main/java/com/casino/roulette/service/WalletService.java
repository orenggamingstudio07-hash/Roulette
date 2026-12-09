package com.casino.roulette.service;

import com.casino.roulette.domain.Player;
import com.casino.roulette.domain.WalletLedger;
import com.casino.roulette.repository.PlayerRepository;
import com.casino.roulette.repository.WalletLedgerRepository;
import org.springframework.data.mongodb.core.FindAndModifyOptions;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;

@Service
public class WalletService {

    private final MongoTemplate mongoTemplate;
    private final PlayerRepository playerRepository;
    private final WalletLedgerRepository walletLedgerRepository;

    public WalletService(
            MongoTemplate mongoTemplate,
            PlayerRepository playerRepository,
            WalletLedgerRepository walletLedgerRepository
    ) {
        this.mongoTemplate = mongoTemplate;
        this.playerRepository = playerRepository;
        this.walletLedgerRepository = walletLedgerRepository;
    }

    /**
     * Atomically debits stake in standalone mode using findAndModify with optimistic version check
     * and appends a BET entry to wallet_ledgers.
     */
    public Player debitBet(Player player, BigDecimal betAmount, long roundNumber, String roundId, String tranId) {
        BigDecimal stake = betAmount.setScale(2, RoundingMode.HALF_UP);
        if (stake.compareTo(BigDecimal.ZERO) <= 0) {
            return player;
        }
        BigDecimal before = player.getBalance().setScale(2, RoundingMode.HALF_UP);
        if (before.compareTo(stake) < 0) {
            throw new IllegalArgumentException("Insufficient balance (" + before + ") for total wager " + stake);
        }

        BigDecimal after = before.subtract(stake).setScale(2, RoundingMode.HALF_UP);
        Criteria criteria = Criteria.where("_id").is(player.getId()).and("balance").gte(stake);
        if (player.getVersion() != null) {
            criteria = criteria.and("version").is(player.getVersion());
        }

        Update update = new Update()
                .set("balance", after)
                .set("totalWagered", player.getTotalWagered().add(stake).setScale(2, RoundingMode.HALF_UP))
                .inc("version", 1L);

        Player updated = mongoTemplate.findAndModify(
                new Query(criteria),
                update,
                FindAndModifyOptions.options().returnNew(true),
                Player.class
        );
        if (updated == null) {
            throw new IllegalStateException("Concurrent wallet modification or insufficient balance during debit.");
        }

        recordLedger(updated.getId(), updated.getUsername(), roundNumber, roundId, "BET", stake.negate(), before, after, tranId);
        return updated;
    }

    /**
     * Atomically credits win payout in standalone mode and appends a WIN entry to wallet_ledgers.
     */
    public Player creditWin(Player player, BigDecimal winAmount, long roundNumber, String roundId, String tranId) {
        BigDecimal payout = winAmount.setScale(2, RoundingMode.HALF_UP);
        if (payout.compareTo(BigDecimal.ZERO) <= 0) {
            return player;
        }
        BigDecimal before = player.getBalance().setScale(2, RoundingMode.HALF_UP);
        BigDecimal after = before.add(payout).setScale(2, RoundingMode.HALF_UP);

        Criteria criteria = Criteria.where("_id").is(player.getId());
        if (player.getVersion() != null) {
            criteria = criteria.and("version").is(player.getVersion());
        }

        Update update = new Update()
                .set("balance", after)
                .set("totalWon", player.getTotalWon().add(payout).setScale(2, RoundingMode.HALF_UP))
                .inc("version", 1L);

        Player updated = mongoTemplate.findAndModify(
                new Query(criteria),
                update,
                FindAndModifyOptions.options().returnNew(true),
                Player.class
        );
        if (updated == null) {
            throw new IllegalStateException("Concurrent wallet modification during win credit.");
        }

        recordLedger(updated.getId(), updated.getUsername(), roundNumber, roundId, "WIN", payout, before, after, tranId);
        return updated;
    }

    /**
     * Syncs local player wallet mirror with the authoritative Operations float balance
     * and records an audit ledger entry.
     */
    public Player syncAuthoritativeBalance(
            Player player,
            BigDecimal authoritativeBalance,
            BigDecimal wageredDelta,
            BigDecimal wonDelta,
            String entryType,
            long roundNumber,
            String roundId,
            String tranId
    ) {
        BigDecimal before = player.getBalance() == null
                ? BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP)
                : player.getBalance().setScale(2, RoundingMode.HALF_UP);
        BigDecimal after = authoritativeBalance.setScale(2, RoundingMode.HALF_UP);

        BigDecimal nextWagered = wageredDelta != null && wageredDelta.compareTo(BigDecimal.ZERO) != 0
                ? player.getTotalWagered().add(wageredDelta).setScale(2, RoundingMode.HALF_UP)
                : player.getTotalWagered();
        BigDecimal nextWon = wonDelta != null && wonDelta.compareTo(BigDecimal.ZERO) != 0
                ? player.getTotalWon().add(wonDelta).setScale(2, RoundingMode.HALF_UP)
                : player.getTotalWon();

        Criteria criteria = Criteria.where("_id").is(player.getId());
        if (player.getVersion() != null) {
            criteria = criteria.and("version").is(player.getVersion());
        }
        Update update = new Update()
                .set("balance", after)
                .set("totalWagered", nextWagered)
                .set("totalWon", nextWon)
                .inc("version", 1L);

        Player saved = mongoTemplate.findAndModify(
                new Query(criteria),
                update,
                FindAndModifyOptions.options().returnNew(true),
                Player.class
        );
        if (saved == null) {
            player.setBalance(after);
            player.setTotalWagered(nextWagered);
            player.setTotalWon(nextWon);
            player.setVersion((player.getVersion() == null ? 0L : player.getVersion()) + 1L);
            saved = playerRepository.save(player);
        }

        BigDecimal netDelta = after.subtract(before).setScale(2, RoundingMode.HALF_UP);
        recordLedger(saved.getId(), saved.getUsername(), roundNumber, roundId, entryType, netDelta, before, after, tranId);
        return saved;
    }

    public void recordLedger(
            String playerId,
            String playerUsername,
            long roundNumber,
            String roundId,
            String entryType,
            BigDecimal amount,
            BigDecimal balanceBefore,
            BigDecimal balanceAfter,
            String tranId
    ) {
        WalletLedger ledger = new WalletLedger();
        ledger.setPlayerId(playerId);
        ledger.setPlayerUsername(playerUsername);
        ledger.setRoundNumber(roundNumber);
        ledger.setRoundId(roundId);
        ledger.setEntryType(entryType);
        ledger.setAmount(amount);
        ledger.setBalanceBefore(balanceBefore);
        ledger.setBalanceAfter(balanceAfter);
        ledger.setTranId(tranId);
        ledger.setCreatedAt(Instant.now());
        walletLedgerRepository.save(ledger);
    }
}

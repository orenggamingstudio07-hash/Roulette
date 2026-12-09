package com.casino.roulette;

import com.casino.roulette.domain.BetType;
import com.casino.roulette.domain.HouseProfitMode;
import com.casino.roulette.dto.AdminDtos.HouseProfitUpdateRequest;
import com.casino.roulette.dto.GameDtos.BetRequest;
import com.casino.roulette.dto.GameDtos.SpinRequest;
import com.casino.roulette.dto.GameDtos.SpinResponse;
import com.casino.roulette.dto.GameDtos.VerifyRequest;
import com.casino.roulette.service.AdminService;
import com.casino.roulette.service.GameService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.TestPropertySource;

import java.math.BigDecimal;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@TestPropertySource(properties = {
        "spring.mongodb.uri=mongodb://127.0.0.1:27017/roulette_test_db",
        "operations.wallet.enabled=false"
})
class RouletteApiTest {

    @Autowired
    private GameService gameService;

    @Autowired
    private AdminService adminService;

    @Test
    void spinAndVerifyRoundEndToEnd() {
        var playerBefore = gameService.getOrCreatePlayer("vip_player");
        var stateBefore = gameService.getGameState();
        assertNotNull(stateBefore.currentServerSeedHash());

        String testSessionId = "sess-test-" + java.util.UUID.randomUUID();
        SpinRequest req = new SpinRequest(
                "vip_player",
                "my-custom-seed",
                List.of(
                        new BetRequest(BetType.STRAIGHT, List.of("17"), new BigDecimal("10.00")),
                        new BetRequest(BetType.TOP_LINE, List.of("0", "00", "1", "2", "3"), new BigDecimal("5.00"))
                ),
                null,
                null,
                null,
                null,
                null,
                null,
                null,
                null,
                testSessionId
        );

        String idemHeader = "idem-" + java.util.UUID.randomUUID();
        SpinResponse res = gameService.spin(req, idemHeader);
        assertNotNull(res.winningPocket());
        assertEquals(new BigDecimal("15.00"), res.totalStake());
        assertEquals(stateBefore.currentServerSeedHash(), res.serverSeedHash());
        assertNotEquals(res.serverSeedHash(), res.nextServerSeedHash());

        SpinResponse duplicateRes = gameService.spin(req, idemHeader);
        assertEquals(res.roundNumber(), duplicateRes.roundNumber());
        assertEquals(res.updatedBalance(), duplicateRes.updatedBalance());

        var verify = gameService.verifyFairness(new VerifyRequest(
                res.revealedServerSeed(),
                res.serverSeedHash(),
                res.clientSeed(),
                res.nonce()
        ));
        assertTrue(verify.hashMatches());
        assertEquals(res.winningPocket(), verify.winningPocket());

        var playerAfter = gameService.getOrCreatePlayer("vip_player");
        assertEquals(
                playerBefore.balance().subtract(res.totalStake()).add(res.totalPayout()),
                playerAfter.balance()
        );

        var dash = adminService.getDashboardStats();
        assertTrue(dash.totalSpins() >= 16);

        var betHistory = gameService.getBetHistory("vip_player", null, testSessionId, 20);
        assertEquals(2, betHistory.size());
        for (var item : betHistory) {
            assertEquals(testSessionId, item.sessionId());
            assertNotNull(item.betId());
            assertFalse(item.betId().isBlank());
            assertEquals(res.roundNumber(), item.roundNumber());
        }
    }

    @Test
    void houseProfitControlAndAnalyticsFlow() {
        try {
            var updatedHp = adminService.updateHouseProfitConfig(new HouseProfitUpdateRequest(
                    true,
                    HouseProfitMode.PROFIT_GUARD,
                    new BigDecimal("15.00"),
                    new BigDecimal("5.00")
            ));
            assertTrue(updatedHp.houseProfitControlEnabled());
            assertEquals(HouseProfitMode.PROFIT_GUARD, updatedHp.houseProfitMode());
            assertEquals(new BigDecimal("5.00"), updatedHp.maxSpinPayoutLimit());

            var spinRes = gameService.spin(new SpinRequest(
                    "vip_player",
                    "hp-test-seed",
                    List.of(new BetRequest(BetType.RED, List.of("1", "3", "5", "7", "9", "12", "14", "16", "18", "19", "21", "23", "25", "27", "30", "32", "34", "36"), new BigDecimal("10.00"))),
                    null, null, null, null, null, null, null, null,
                    "hp-session-1"
            ), "hp-idem-" + java.util.UUID.randomUUID());

            assertTrue(spinRes.totalPayout().compareTo(new BigDecimal("5.00")) <= 0);

            var rounds = adminService.getRounds(10);
            var matched = rounds.stream()
                    .filter(r -> r.roundNumber() == spinRes.roundNumber())
                    .findFirst()
                    .orElseThrow();
            assertEquals("PROFIT_GUARD", matched.houseProfitMode());

            var dash = adminService.getDashboardStats();
            assertNotNull(dash.houseProfitConfig());
            assertTrue(dash.houseProfitConfig().houseProfitControlEnabled());
            assertFalse(dash.betTypeBreakdown().isEmpty());
            assertFalse(dash.profitTrend().isEmpty());
            assertFalse(dash.topPlayers().isEmpty());

            var ledgers = adminService.getLedgers("vip_player", null, 20);
            assertFalse(ledgers.isEmpty());

            var roundsPage = adminService.getRoundsPage(0, 5, "vip_player", false);
            assertFalse(roundsPage.items().isEmpty());
            assertTrue(roundsPage.items().size() <= 5);
            assertTrue(roundsPage.totalElements() >= roundsPage.items().size());

            var ledgersPage = adminService.getLedgersPage(0, 5, "vip_player", null);
            assertFalse(ledgersPage.items().isEmpty());
            assertTrue(ledgersPage.items().size() <= 5);
        } finally {
            adminService.updateHouseProfitConfig(new HouseProfitUpdateRequest(
                    false,
                    HouseProfitMode.STANDARD_FAIR,
                    HouseProfitMode.STANDARD_FAIR.getDefaultTargetProfitPercent(),
                    BigDecimal.ZERO
            ));
        }
    }
}

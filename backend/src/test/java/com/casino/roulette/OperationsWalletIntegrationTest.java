package com.casino.roulette;

import com.casino.roulette.domain.BetType;
import com.casino.roulette.domain.TableConfig;
import com.casino.roulette.dto.GameDtos.BetRequest;
import com.casino.roulette.dto.GameDtos.RefundRequest;
import com.casino.roulette.dto.GameDtos.SessionBootRequest;
import com.casino.roulette.dto.GameDtos.SpinRequest;
import com.casino.roulette.engine.AmericanWheel;
import com.casino.roulette.engine.ProvablyFairRng;
import com.casino.roulette.repository.PlayerRepository;
import com.casino.roulette.repository.TableConfigRepository;
import com.casino.roulette.repository.WalletLedgerRepository;
import com.casino.roulette.service.GameService;
import com.casino.roulette.service.OperationsWalletClient;
import com.casino.roulette.service.OperationsWalletClient.WalletBusinessRefusalException;
import com.casino.roulette.service.OperationsWalletClient.WalletSessionExpiredException;
import com.casino.roulette.service.OperationsWalletClient.WalletTransientException;
import com.sun.net.httpserver.HttpServer;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.data.domain.PageRequest;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;

import java.io.IOException;
import java.math.BigDecimal;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.concurrent.atomic.AtomicReference;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
class OperationsWalletIntegrationTest {

    private static HttpServer mockOpsServer;
    private static final AtomicReference<String> lastBalanceReq = new AtomicReference<>("");
    private static final List<String> transferRequests = new CopyOnWriteArrayList<>();
    private static final AtomicReference<String> lastInternalKey = new AtomicReference<>("");
    private static final AtomicReference<String> transferMode = new AtomicReference<>("OK");
    private static final AtomicInteger fail502Count = new AtomicInteger(0);
    private static final AtomicInteger failWin502Count = new AtomicInteger(0);

    private static boolean isWinTransferCall(String reqBody) {
        return reqBody.contains("\"bet\":0.00")
                && (reqBody.contains("-2\"") || reqBody.contains("\"game_type\":\"win\""));
    }

    @BeforeAll
    static void startMockOperationsServer() throws IOException {
        mockOpsServer = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        mockOpsServer.createContext("/api/v1/wallet/balance", exchange -> {
            lastInternalKey.set(exchange.getRequestHeaders().getFirst("X-Internal-Key"));
            String reqBody = new String(exchange.getRequestBody().readAllBytes(), StandardCharsets.UTF_8);
            lastBalanceReq.set(reqBody);
            byte[] resp = "{\"status\":true,\"message\":1500.75}".getBytes(StandardCharsets.UTF_8);
            exchange.getResponseHeaders().add("Content-Type", "application/json");
            exchange.sendResponseHeaders(200, resp.length);
            exchange.getResponseBody().write(resp);
            exchange.close();
        });
        mockOpsServer.createContext("/api/v1/wallet/credit-transfer", exchange -> {
            lastInternalKey.set(exchange.getRequestHeaders().getFirst("X-Internal-Key"));
            String reqBody = new String(exchange.getRequestBody().readAllBytes(), StandardCharsets.UTF_8);
            transferRequests.add(reqBody);

            int status = 200;
            String json;
            if (fail502Count.getAndDecrement() > 0
                    || (isWinTransferCall(reqBody) && failWin502Count.getAndDecrement() > 0)) {
                status = 502;
                json = "{\"status\":false,\"code\":\"ERR-0021\",\"message\":\"Bad gateway\"}";
            } else {
                switch (transferMode.get()) {
                    case "REFUSE_400" -> {
                        status = 400;
                        json = "{\"status\":false,\"message\":\"Insufficient balance\"}";
                    }
                    case "EXPIRED_401" -> {
                        status = 401;
                        json = "{\"status\":false,\"code\":\"ERR-0011\",\"message\":\"Session expired\"}";
                    }
                    case "REFUSE_WIN_400" -> {
                        if (isWinTransferCall(reqBody)) {
                            status = 400;
                            json = "{\"status\":false,\"message\":\"Win payout rejected\"}";
                        } else if (reqBody.contains("\"game_type\":\"refund\"")) {
                            json = "{\"status\":true,\"message\":1500.75}";
                        } else {
                            json = "{\"status\":true,\"message\":1490.75}";
                        }
                    }
                    case "WIN_OK" -> json = isWinTransferCall(reqBody)
                            ? "{\"status\":true,\"message\":1840.75}"
                            : "{\"status\":true,\"message\":1490.75}";
                    case "REFUND_OK" -> json = "{\"status\":true,\"message\":1500.75}";
                    default -> json = "{\"status\":true,\"message\":1490.75}";
                }
            }

            byte[] resp = json.getBytes(StandardCharsets.UTF_8);
            exchange.getResponseHeaders().add("Content-Type", "application/json");
            exchange.sendResponseHeaders(status, resp.length);
            exchange.getResponseBody().write(resp);
            exchange.close();
        });
        mockOpsServer.start();
    }

    @AfterAll
    static void stopMockOperationsServer() {
        if (mockOpsServer != null) {
            mockOpsServer.stop(0);
        }
    }

    @DynamicPropertySource
    static void registerProps(DynamicPropertyRegistry registry) {
        registry.add("spring.mongodb.uri", () -> "mongodb://127.0.0.1:27017/roulette_test_db");
        registry.add("operations.wallet.enabled", () -> "true");
        registry.add("operations.wallet.settlement-mode", () -> "split_spin");
        registry.add("operations.wallet.base-url", () -> "http://127.0.0.1:" + mockOpsServer.getAddress().getPort());
        registry.add("operations.wallet.internal-key", () -> "test-secret-key");
    }

    @Autowired
    private GameService gameService;

    @Autowired
    private OperationsWalletClient walletClient;

    @Autowired
    private PlayerRepository playerRepository;

    @Autowired
    private TableConfigRepository tableConfigRepository;

    @Autowired
    private WalletLedgerRepository walletLedgerRepository;

    @Autowired
    private ProvablyFairRng rng;

    private String predictNextPocket(String clientSeed) {
        TableConfig tc = tableConfigRepository.findById(TableConfig.SINGLETON_ID).orElseThrow();
        int idx = rng.derivePocketIndex(tc.getCurrentServerSeed(), clientSeed, tc.getNextNonce());
        return AmericanWheel.getPocketAt(idx);
    }

    private String pickLosingPocket(String clientSeed) {
        String winner = predictNextPocket(clientSeed);
        return "17".equals(winner) ? "18" : "17";
    }

    @Test
    void bootSpinRetryRefundAndErrorPlaybook() {
        assertTrue(walletClient.isEnabled());
        assertTrue(walletClient.isConfigured());
        assertTrue(gameService.getGameState().opsEnabled());
        assertThrows(IllegalStateException.class, () -> gameService.getOrCreatePlayer("demo_user"));
        assertThrows(IllegalStateException.class, () -> gameService.spin(new SpinRequest(
                "demo_user",
                "seed-no-ops",
                List.of(new BetRequest(BetType.STRAIGHT, List.of("17"), new BigDecimal("10.00")))
        )));
        transferMode.set("OK");
        fail502Count.set(0);
        failWin502Count.set(0);
        transferRequests.clear();
        String runTag = java.util.UUID.randomUUID().toString().substring(0, 8);

        // 1. Initial balance (2051)
        var player = gameService.bootOperatorSession(new SessionBootRequest(
                "1e5e5ad8-a2b09164-b240b1f1-e1ef5c62",
                "ALPHA-TEST",
                "1001",
                "roulette_vip",
                "Alice",
                "u123",
                "INR",
                "en",
                "ext-1"
        ));
        assertEquals("test-secret-key", lastInternalKey.get());
        assertTrue(lastBalanceReq.get().contains("\"token\":\"1e5e5ad8-a2b09164-b240b1f1-e1ef5c62\""));
        assertEquals(new BigDecimal("1500.75"), player.balance());

        // 2. Transient 502 retry reuses exact same -1 tranid internally (losing spin sends only Call 1 'spin' debit)
        fail502Count.set(1);
        String losePocket1 = pickLosingPocket("seed-1-" + runTag);
        var spinRes = gameService.spin(new SpinRequest(
                "Alice",
                "seed-1-" + runTag,
                List.of(new BetRequest(BetType.STRAIGHT, List.of(losePocket1), new BigDecimal("10.00"))),
                null,
                "1e5e5ad8-a2b09164-b240b1f1-e1ef5c62",
                "ALPHA-TEST",
                "1001",
                "roulette_vip",
                "ext-1",
                "u123",
                "client-spin-abc-" + runTag
        ));
        assertEquals(2, transferRequests.size());
        assertEquals(transferRequests.get(0), transferRequests.get(1));
        assertTrue(transferRequests.get(0).contains("\"gid\":1001"));
        assertTrue(transferRequests.get(0).contains("\"ttype\":1"));
        assertTrue(transferRequests.get(0).contains("\"game_type\":\"spin\""));
        assertTrue(transferRequests.get(0).contains("-1\""));
        assertEquals(new BigDecimal("1490.75"), spinRes.updatedBalance());

        // 3. Exhausted 502s throw WalletTransientException, and client retry reuses exact same -1 tranid
        long nonceBeforeTransient = gameService.getGameState().nextNonce();
        fail502Count.set(3);
        String losePocket2 = pickLosingPocket("seed-2-" + runTag);
        assertThrows(WalletTransientException.class, () -> gameService.spin(new SpinRequest(
                "Alice",
                "seed-2-" + runTag,
                List.of(new BetRequest(BetType.STRAIGHT, List.of(losePocket2), new BigDecimal("10.00"))),
                null,
                "1e5e5ad8-a2b09164-b240b1f1-e1ef5c62",
                "ALPHA-TEST",
                "1001",
                "roulette_vip",
                "ext-1",
                "u123",
                "client-spin-retry-xyz-" + runTag
        )));
        assertEquals(nonceBeforeTransient, gameService.getGameState().nextNonce());

        int beforeRetryIdx = transferRequests.size() - 1;
        fail502Count.set(0);
        var retryRes = gameService.spin(new SpinRequest(
                "Alice",
                "seed-2-" + runTag,
                List.of(new BetRequest(BetType.STRAIGHT, List.of(losePocket2), new BigDecimal("10.00"))),
                null,
                "1e5e5ad8-a2b09164-b240b1f1-e1ef5c62",
                "ALPHA-TEST",
                "1001",
                "roulette_vip",
                "ext-1",
                "u123",
                "client-spin-retry-xyz-" + runTag
        ));
        assertEquals(transferRequests.get(beforeRetryIdx), transferRequests.get(transferRequests.size() - 1));
        assertEquals(nonceBeforeTransient + 1, gameService.getGameState().nextNonce());
        assertEquals(new BigDecimal("1490.75"), retryRes.updatedBalance());

        // 4. 400 business refusal on bet does not mutate round state
        long nonceBeforeRefuse = gameService.getGameState().nextNonce();
        transferMode.set("REFUSE_400");
        assertThrows(WalletBusinessRefusalException.class, () -> gameService.spin(new SpinRequest(
                "Alice",
                "seed-3-" + runTag,
                List.of(new BetRequest(BetType.STRAIGHT, List.of("17"), new BigDecimal("10.00"))),
                null,
                "1e5e5ad8-a2b09164-b240b1f1-e1ef5c62",
                "ALPHA-TEST",
                "1001",
                "roulette_vip",
                "ext-1",
                "u123",
                "client-spin-refuse-" + runTag
        )));
        assertEquals(nonceBeforeRefuse, gameService.getGameState().nextNonce());

        // 5. ERR-0011 session expiry throws WalletSessionExpiredException
        transferMode.set("EXPIRED_401");
        assertThrows(WalletSessionExpiredException.class, () -> gameService.spin(new SpinRequest(
                "Alice",
                "seed-4-" + runTag,
                List.of(new BetRequest(BetType.STRAIGHT, List.of("17"), new BigDecimal("10.00"))),
                null,
                "1e5e5ad8-a2b09164-b240b1f1-e1ef5c62",
                "ALPHA-TEST",
                "1001",
                "roulette_vip",
                "ext-1",
                "u123",
                "client-spin-expired-" + runTag
        )));

        // 6. Winning payout spin sends Call 1 (-1: bet > 0, win = 0) then Call 2 (-2: bet = 0, win > 0), both game_type="spin"
        transferMode.set("WIN_OK");
        transferRequests.clear();
        String winningPocket = predictNextPocket("seed-win-" + runTag);
        fail502Count.set(0);
        var winRes = gameService.spin(new SpinRequest(
                "Alice",
                "seed-win-" + runTag,
                List.of(new BetRequest(BetType.STRAIGHT, List.of(winningPocket), new BigDecimal("10.00"))),
                null,
                "1e5e5ad8-a2b09164-b240b1f1-e1ef5c62",
                "ALPHA-TEST",
                "1001",
                "roulette_vip",
                "ext-1",
                "u123",
                "client-spin-win-" + runTag
        ));
        assertEquals(2, transferRequests.size());
        assertTrue(transferRequests.get(0).contains("\"game_type\":\"spin\""));
        assertTrue(transferRequests.get(0).contains("-1\""));
        assertTrue(transferRequests.get(0).contains("\"bet\":10.00"));
        assertTrue(transferRequests.get(0).contains("\"win\":0.00"));
        assertTrue(transferRequests.get(1).contains("\"game_type\":\"spin\""));
        assertTrue(transferRequests.get(1).contains("-2\""));
        assertTrue(transferRequests.get(1).contains("\"bet\":0.00"));
        assertTrue(transferRequests.get(1).contains("\"win\":360.00"));
        assertEquals(new BigDecimal("1840.75"), winRes.updatedBalance());
        assertEquals(
                new BigDecimal("1840.75"),
                playerRepository.findByUsername("alpha-test__alice").orElseThrow().getBalance()
        );

        // 6b. Transient 502 exhausting Call 2 (-2) skips Call 1 (-1) on client retry and only retries Call 2 (-2)
        transferRequests.clear();
        failWin502Count.set(3);
        String winningPocketRetry = predictNextPocket("seed-win-retry-" + runTag);
        assertThrows(WalletTransientException.class, () -> gameService.spin(new SpinRequest(
                "Alice",
                "seed-win-retry-" + runTag,
                List.of(new BetRequest(BetType.STRAIGHT, List.of(winningPocketRetry), new BigDecimal("10.00"))),
                null,
                "1e5e5ad8-a2b09164-b240b1f1-e1ef5c62",
                "ALPHA-TEST",
                "1001",
                "roulette_vip",
                "ext-1",
                "u123",
                "client-spin-win-retry-" + runTag
        )));
        assertEquals(4, transferRequests.size()); // 1 bet (-1) + 3 failed win (-2) attempts
        assertTrue(transferRequests.get(0).contains("-1\""));
        String failedWinReq = transferRequests.get(3);
        assertTrue(failedWinReq.contains("-2\""));

        transferRequests.clear();
        failWin502Count.set(0);
        var winRetryRes = gameService.spin(new SpinRequest(
                "Alice",
                "seed-win-retry-" + runTag,
                List.of(new BetRequest(BetType.STRAIGHT, List.of(winningPocketRetry), new BigDecimal("10.00"))),
                null,
                "1e5e5ad8-a2b09164-b240b1f1-e1ef5c62",
                "ALPHA-TEST",
                "1001",
                "roulette_vip",
                "ext-1",
                "u123",
                "client-spin-win-retry-" + runTag
        ));
        assertEquals(1, transferRequests.size()); // ONLY Call 2 (-2) retried, Call 1 (-1) NOT re-sent!
        assertEquals(failedWinReq, transferRequests.get(0));
        assertEquals(new BigDecimal("1840.75"), winRetryRes.updatedBalance());

        // 6c. Persistent idempotency returns cached SpinResponse without hitting Operations again
        transferRequests.clear();
        var cachedRes = gameService.spin(new SpinRequest(
                "Alice",
                "seed-win-retry-" + runTag,
                List.of(new BetRequest(BetType.STRAIGHT, List.of(winningPocketRetry), new BigDecimal("10.00"))),
                null,
                "1e5e5ad8-a2b09164-b240b1f1-e1ef5c62",
                "ALPHA-TEST",
                "1001",
                "roulette_vip",
                "ext-1",
                "u123",
                "client-spin-win-retry-" + runTag
        ));
        assertEquals(0, transferRequests.size());
        assertEquals(winRetryRes.roundNumber(), cachedRes.roundNumber());

        // 7. If Call 2 (-2) fails with a business refusal after Call 1 (-1) succeeded, backend automatically issues a refund
        transferRequests.clear();
        transferMode.set("REFUSE_WIN_400");
        String winningPocketForRefund = predictNextPocket("seed-win-refuse-" + runTag);
        assertThrows(WalletBusinessRefusalException.class, () -> gameService.spin(new SpinRequest(
                "Alice",
                "seed-win-refuse-" + runTag,
                List.of(new BetRequest(BetType.STRAIGHT, List.of(winningPocketForRefund), new BigDecimal("10.00"))),
                null,
                "1e5e5ad8-a2b09164-b240b1f1-e1ef5c62",
                "ALPHA-TEST",
                "1001",
                "roulette_vip",
                "ext-1",
                "u123",
                "client-spin-win-refuse-" + runTag
        )));
        assertEquals(3, transferRequests.size());
        assertTrue(transferRequests.get(0).contains("-1\""));
        assertTrue(transferRequests.get(1).contains("-2\""));
        assertTrue(transferRequests.get(2).contains("\"game_type\":\"refund\""));
        assertTrue(transferRequests.get(2).contains("\"ttype\":2"));
        assertEquals(
                new BigDecimal("1500.75"),
                playerRepository.findByUsername("alpha-test__alice").orElseThrow().getBalance()
        );
        var ledgers = walletLedgerRepository.findByPlayerUsernameOrderByCreatedAtDesc("alpha-test__alice", PageRequest.of(0, 5));
        assertFalse(ledgers.isEmpty());
        assertEquals("REFUND", ledgers.get(0).getEntryType());

        // 8. Refund transfer (game_type: "refund", ttype: 2, tranid: 1001-rnd8841-refund) syncs DB mirror too
        transferMode.set("REFUND_OK");
        BigDecimal refundedBal = gameService.refundAbortedRound(new RefundRequest(
                "1e5e5ad8-a2b09164-b240b1f1-e1ef5c62",
                "ALPHA-TEST",
                "u123",
                "1001",
                new BigDecimal("10.00"),
                "rnd8841",
                "Alice"
        ));
        String lastRefund = transferRequests.get(transferRequests.size() - 1);
        assertTrue(lastRefund.contains("\"game_type\":\"refund\""));
        assertTrue(lastRefund.contains("\"ttype\":2"));
        assertTrue(lastRefund.contains("\"tranid\":\"1001-rnd8841-refund\""));
        assertTrue(lastRefund.contains("\"win\":0.00"));
        assertEquals(new BigDecimal("1500.75"), refundedBal);
        assertEquals(
                new BigDecimal("1500.75"),
                playerRepository.findByUsername("alpha-test__alice").orElseThrow().getBalance()
        );
    }
}

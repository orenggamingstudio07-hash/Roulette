package com.casino.roulette;

import com.casino.roulette.domain.BetType;
import com.casino.roulette.dto.GameDtos.BetRequest;
import com.casino.roulette.dto.GameDtos.RefundRequest;
import com.casino.roulette.dto.GameDtos.SessionBootRequest;
import com.casino.roulette.dto.GameDtos.SpinRequest;
import com.casino.roulette.repository.PlayerRepository;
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
            if (fail502Count.getAndDecrement() > 0) {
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
                    case "WIN_OK" -> json = "{\"status\":true,\"message\":1840.75}";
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
        registry.add("operations.wallet.base-url", () -> "http://127.0.0.1:" + mockOpsServer.getAddress().getPort());
        registry.add("operations.wallet.internal-key", () -> "test-secret-key");
    }

    @Autowired
    private GameService gameService;

    @Autowired
    private OperationsWalletClient walletClient;

    @Autowired
    private PlayerRepository playerRepository;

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
        transferRequests.clear();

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

        // 2. Transient 502 retry reuses exact same tranid internally
        fail502Count.set(1);
        var spinRes = gameService.spin(new SpinRequest(
                "Alice",
                "seed-1",
                List.of(new BetRequest(BetType.STRAIGHT, List.of("17"), new BigDecimal("10.00"))),
                null,
                "1e5e5ad8-a2b09164-b240b1f1-e1ef5c62",
                "ALPHA-TEST",
                "1001",
                "roulette_vip",
                "ext-1",
                "u123",
                "client-spin-abc"
        ));
        assertEquals(2, transferRequests.size());
        assertEquals(transferRequests.get(0), transferRequests.get(1));
        assertTrue(transferRequests.get(0).contains("\"gid\":1001"));
        assertTrue(transferRequests.get(0).contains("\"ttype\":1"));
        assertEquals(new BigDecimal("1490.75"), spinRes.updatedBalance());

        // 3. Exhausted 502s throw WalletTransientException, and client retry reuses exact same tranid
        long nonceBeforeTransient = gameService.getGameState().nextNonce();
        fail502Count.set(3);
        assertThrows(WalletTransientException.class, () -> gameService.spin(new SpinRequest(
                "Alice",
                "seed-2",
                List.of(new BetRequest(BetType.STRAIGHT, List.of("17"), new BigDecimal("10.00"))),
                null,
                "1e5e5ad8-a2b09164-b240b1f1-e1ef5c62",
                "ALPHA-TEST",
                "1001",
                "roulette_vip",
                "ext-1",
                "u123",
                "client-spin-retry-xyz"
        )));
        assertEquals(nonceBeforeTransient, gameService.getGameState().nextNonce());

        int beforeRetryIdx = transferRequests.size() - 1;
        fail502Count.set(0);
        var retryRes = gameService.spin(new SpinRequest(
                "Alice",
                "seed-2",
                List.of(new BetRequest(BetType.STRAIGHT, List.of("17"), new BigDecimal("10.00"))),
                null,
                "1e5e5ad8-a2b09164-b240b1f1-e1ef5c62",
                "ALPHA-TEST",
                "1001",
                "roulette_vip",
                "ext-1",
                "u123",
                "client-spin-retry-xyz"
        ));
        assertEquals(transferRequests.get(beforeRetryIdx), transferRequests.get(transferRequests.size() - 1));
        assertEquals(nonceBeforeTransient + 1, gameService.getGameState().nextNonce());
        assertEquals(new BigDecimal("1490.75"), retryRes.updatedBalance());

        // 4. 400 business refusal does not mutate round state
        long nonceBeforeRefuse = gameService.getGameState().nextNonce();
        transferMode.set("REFUSE_400");
        assertThrows(WalletBusinessRefusalException.class, () -> gameService.spin(new SpinRequest(
                "Alice",
                "seed-3",
                List.of(new BetRequest(BetType.STRAIGHT, List.of("17"), new BigDecimal("10.00"))),
                null,
                "1e5e5ad8-a2b09164-b240b1f1-e1ef5c62",
                "ALPHA-TEST",
                "1001",
                "roulette_vip",
                "ext-1",
                "u123",
                "client-spin-refuse"
        )));
        assertEquals(nonceBeforeRefuse, gameService.getGameState().nextNonce());

        // 5. ERR-0011 session expiry throws WalletSessionExpiredException
        transferMode.set("EXPIRED_401");
        assertThrows(WalletSessionExpiredException.class, () -> gameService.spin(new SpinRequest(
                "Alice",
                "seed-4",
                List.of(new BetRequest(BetType.STRAIGHT, List.of("17"), new BigDecimal("10.00"))),
                null,
                "1e5e5ad8-a2b09164-b240b1f1-e1ef5c62",
                "ALPHA-TEST",
                "1001",
                "roulette_vip",
                "ext-1",
                "u123",
                "client-spin-expired"
        )));

        // 6. Payout spin syncs authoritative winning balance to response & player DB mirror
        transferMode.set("WIN_OK");
        var winRes = gameService.spin(new SpinRequest(
                "Alice",
                "seed-win",
                List.of(new BetRequest(BetType.STRAIGHT, List.of("17"), new BigDecimal("10.00"))),
                null,
                "1e5e5ad8-a2b09164-b240b1f1-e1ef5c62",
                "ALPHA-TEST",
                "1001",
                "roulette_vip",
                "ext-1",
                "u123",
                "client-spin-win"
        ));
        assertEquals(new BigDecimal("1840.75"), winRes.updatedBalance());
        assertEquals(
                new BigDecimal("1840.75"),
                playerRepository.findByUsername("alpha-test__alice").orElseThrow().getBalance()
        );

        // 7. Refund transfer (game_type: "refund", ttype: 2, tranid: 1001-rnd8841-refund) syncs DB mirror too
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

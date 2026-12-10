package com.casino.roulette.controller;

import com.casino.roulette.dto.GameDtos.*;
import com.casino.roulette.service.GameService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/game")
public class GameController {

    private final GameService gameService;

    public GameController(GameService gameService) {
        this.gameService = gameService;
    }

    @GetMapping("/state")
    public GameStateResponse getState(
            @RequestParam(required = false) String username,
            @RequestParam(required = false) String partnerCode
    ) {
        return gameService.getGameState(username, partnerCode);
    }

    @PostMapping("/session/boot")
    public PlayerDto bootSession(@Valid @RequestBody SessionBootRequest request) {
        return gameService.bootOperatorSession(request);
    }

    @PostMapping("/session/refund")
    public Map<String, Object> refundSessionRound(@Valid @RequestBody RefundRequest request) {
        BigDecimal balance = gameService.refundAbortedRound(request);
        return Map.of("status", true, "balance", balance, "updatedBalance", balance);
    }

    @GetMapping("/player/{username}")
    public PlayerDto getPlayer(@PathVariable String username) {
        return gameService.getOrCreatePlayer(username);
    }

    @PostMapping("/player/{username}/topup")
    public PlayerDto topUp(@PathVariable String username, @Valid @RequestBody TopUpRequest request) {
        return gameService.topUpPlayer(username, request);
    }

    @PostMapping("/bet")
    public PlaceRoundBetResponse placeRoundBet(
            @Valid @RequestBody SpinRequest request,
            @RequestHeader(value = "x-idempotency-key", required = false) String idempotencyKey
    ) {
        return gameService.placeRoundBet(request, idempotencyKey);
    }

    @PostMapping("/spin")
    public SpinResponse spin(
            @Valid @RequestBody SpinRequest request,
            @RequestHeader(value = "x-idempotency-key", required = false) String idempotencyKey
    ) {
        return gameService.spin(request, idempotencyKey);
    }

    @PostMapping("/verify")
    public VerifyResponse verify(@Valid @RequestBody VerifyRequest request) {
        return gameService.verifyFairness(request);
    }

    @GetMapping("/history")
    public List<RecentSpinDto> history(@RequestParam(defaultValue = "20") int limit) {
        return gameService.getHistory(limit);
    }

    @GetMapping("/bet-history")
    public List<BetHistoryItemDto> betHistory(
            @RequestParam(required = false) String username,
            @RequestParam(required = false) String partnerCode,
            @RequestParam(required = false) String sessionId,
            @RequestParam(defaultValue = "100") int limit
    ) {
        return gameService.getBetHistory(username, partnerCode, sessionId, limit);
    }
}

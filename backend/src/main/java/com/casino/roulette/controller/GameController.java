package com.casino.roulette.controller;

import com.casino.roulette.dto.GameDtos.*;
import com.casino.roulette.service.GameService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/game")
public class GameController {

    private final GameService gameService;

    public GameController(GameService gameService) {
        this.gameService = gameService;
    }

    @GetMapping("/state")
    public GameStateResponse getState() {
        return gameService.getGameState();
    }

    @GetMapping("/player/{username}")
    public PlayerDto getPlayer(@PathVariable String username) {
        return gameService.getOrCreatePlayer(username);
    }

    @PostMapping("/player/{username}/topup")
    public PlayerDto topUp(@PathVariable String username, @Valid @RequestBody TopUpRequest request) {
        return gameService.topUpPlayer(username, request);
    }

    @PostMapping("/spin")
    public SpinResponse spin(@Valid @RequestBody SpinRequest request) {
        return gameService.spin(request);
    }

    @PostMapping("/verify")
    public VerifyResponse verify(@Valid @RequestBody VerifyRequest request) {
        return gameService.verifyFairness(request);
    }

    @GetMapping("/history")
    public List<RecentSpinDto> history(@RequestParam(defaultValue = "20") int limit) {
        return gameService.getHistory(limit);
    }
}

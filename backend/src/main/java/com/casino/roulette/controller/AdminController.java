package com.casino.roulette.controller;

import com.casino.roulette.dto.AdminDtos.*;
import com.casino.roulette.dto.GameDtos.PlayerDto;
import com.casino.roulette.dto.GameDtos.TableConfigDto;
import com.casino.roulette.service.AdminService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin")
public class AdminController {

    private final AdminService adminService;

    public AdminController(AdminService adminService) {
        this.adminService = adminService;
    }

    @GetMapping("/dashboard")
    public DashboardStatsResponse getDashboard() {
        return adminService.getDashboardStats();
    }

    @GetMapping("/rounds")
    public List<RoundSummaryDto> getRounds(@RequestParam(defaultValue = "50") int limit) {
        return adminService.getRounds(limit);
    }

    @GetMapping("/players")
    public List<PlayerDto> getPlayers() {
        return adminService.getPlayers();
    }

    @PatchMapping("/players/{id}")
    public PlayerDto updatePlayer(@PathVariable String id, @RequestBody PlayerUpdateRequest request) {
        return adminService.updatePlayer(id, request);
    }

    @GetMapping("/config")
    public TableConfigDto getConfig() {
        return adminService.getTableConfig();
    }

    @PutMapping("/config")
    public TableConfigDto updateConfig(@Valid @RequestBody TableConfigUpdateRequest request) {
        return adminService.updateTableConfig(request);
    }
}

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

    @GetMapping("/rounds/page")
    public PageResponse<RoundSummaryDto> getRoundsPage(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "false") boolean onlyGuarded
    ) {
        return adminService.getRoundsPage(page, size, search, onlyGuarded);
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

    @GetMapping("/house-profit")
    public HouseProfitConfigDto getHouseProfitConfig() {
        return adminService.getHouseProfitConfig();
    }

    @PutMapping("/house-profit")
    public HouseProfitConfigDto updateHouseProfitConfig(@Valid @RequestBody HouseProfitUpdateRequest request) {
        return adminService.updateHouseProfitConfig(request);
    }

    @GetMapping("/ledgers")
    public List<WalletLedgerDto> getLedgers(
            @RequestParam(required = false) String username,
            @RequestParam(required = false) String entryType,
            @RequestParam(defaultValue = "100") int limit
    ) {
        return adminService.getLedgers(username, entryType, limit);
    }

    @GetMapping("/ledgers/page")
    public PageResponse<WalletLedgerDto> getLedgersPage(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "25") int size,
            @RequestParam(required = false) String username,
            @RequestParam(required = false) String entryType
    ) {
        return adminService.getLedgersPage(page, size, username, entryType);
    }
}

package com.casino.roulette.service;

import com.casino.roulette.domain.IdempotencyRecord;
import com.casino.roulette.repository.IdempotencyRecordRepository;
import org.springframework.stereotype.Service;

import java.util.Optional;

@Service
public class IdempotencyService {

    private final IdempotencyRecordRepository repository;

    public IdempotencyService(IdempotencyRecordRepository repository) {
        this.repository = repository;
    }

    public Optional<IdempotencyRecord> find(String key) {
        if (key == null || key.isBlank()) {
            return Optional.empty();
        }
        return repository.findById(key.trim());
    }

    public IdempotencyRecord save(IdempotencyRecord record) {
        return repository.save(record);
    }

    public void delete(String key) {
        if (key != null && !key.isBlank()) {
            repository.deleteById(key.trim());
        }
    }
}

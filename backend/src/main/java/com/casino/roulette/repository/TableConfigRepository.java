package com.casino.roulette.repository;

import com.casino.roulette.domain.TableConfig;
import org.springframework.data.mongodb.repository.MongoRepository;

public interface TableConfigRepository extends MongoRepository<TableConfig, String> {
}

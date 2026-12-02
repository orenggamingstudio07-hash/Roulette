package com.casino.roulette.repository;

import com.casino.roulette.domain.SpinRound;
import org.springframework.data.domain.Pageable;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;
import java.util.Optional;

public interface SpinRoundRepository extends MongoRepository<SpinRound, String>, SpinRoundRepositoryCustom {

    List<SpinRound> findAllByOrderByRoundNumberDesc(Pageable pageable);

    Optional<SpinRound> findTopByOrderByRoundNumberDesc();
}

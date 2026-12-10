package com.casino.roulette.repository;

import com.casino.roulette.domain.RoundEntry;
import org.springframework.data.domain.Pageable;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;
import java.util.Optional;

public interface RoundEntryRepository extends MongoRepository<RoundEntry, String> {

    List<RoundEntry> findByRoundNumberOrderByCreatedAtAsc(long roundNumber);

    List<RoundEntry> findByRoundNumberAndStatusOrderByCreatedAtAsc(long roundNumber, String status);

    List<RoundEntry> findByRoundNumberAndPlayerUsernameOrderByCreatedAtAsc(long roundNumber, String playerUsername);

    List<RoundEntry> findByPlayerUsernameAndStatusOrderByCreatedAtDesc(String playerUsername, String status, Pageable pageable);

    List<RoundEntry> findBySessionIdAndStatusOrderByCreatedAtDesc(String sessionId, String status, Pageable pageable);

    List<RoundEntry> findByStatusOrderByCreatedAtDesc(String status, Pageable pageable);

    Optional<RoundEntry> findByIdempotencyKey(String idempotencyKey);
}

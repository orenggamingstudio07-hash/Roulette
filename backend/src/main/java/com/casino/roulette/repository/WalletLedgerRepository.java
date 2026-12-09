package com.casino.roulette.repository;

import com.casino.roulette.domain.WalletLedger;
import org.springframework.data.domain.Pageable;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface WalletLedgerRepository extends MongoRepository<WalletLedger, String> {

    List<WalletLedger> findByPlayerUsernameOrderByCreatedAtDesc(String playerUsername, Pageable pageable);

    List<WalletLedger> findAllByOrderByCreatedAtDesc(Pageable pageable);

    List<WalletLedger> findByEntryTypeOrderByCreatedAtDesc(String entryType, Pageable pageable);

    List<WalletLedger> findByPlayerUsernameAndEntryTypeOrderByCreatedAtDesc(String playerUsername, String entryType, Pageable pageable);
}

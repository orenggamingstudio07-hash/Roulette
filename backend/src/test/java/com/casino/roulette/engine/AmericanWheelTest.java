package com.casino.roulette.engine;

import com.casino.roulette.domain.BetType;
import com.casino.roulette.domain.PocketColor;
import org.junit.jupiter.api.Test;

import java.util.HashSet;
import java.util.List;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.*;

class AmericanWheelTest {

    @Test
    void wheelHas38UniquePocketsWithCorrectColors() {
        assertEquals(38, AmericanWheel.WHEEL_ORDER.size());
        Set<String> unique = new HashSet<>(AmericanWheel.WHEEL_ORDER);
        assertEquals(38, unique.size());
        assertTrue(unique.contains("0"));
        assertTrue(unique.contains("00"));
        assertEquals(PocketColor.GREEN, AmericanWheel.getColor("0"));
        assertEquals(PocketColor.GREEN, AmericanWheel.getColor("00"));
        assertEquals(PocketColor.RED, AmericanWheel.getColor("1"));
        assertEquals(PocketColor.BLACK, AmericanWheel.getColor("2"));
        assertEquals(PocketColor.RED, AmericanWheel.getColor("32"));
    }

    @Test
    void validatesLegalInsideAndOutsideBets() {
        assertDoesNotThrow(() -> AmericanWheel.validateBetNumbers(BetType.STRAIGHT, List.of("00")));
        assertDoesNotThrow(() -> AmericanWheel.validateBetNumbers(BetType.SPLIT, List.of("0", "00")));
        assertDoesNotThrow(() -> AmericanWheel.validateBetNumbers(BetType.SPLIT, List.of("1", "4")));
        assertDoesNotThrow(() -> AmericanWheel.validateBetNumbers(BetType.SPLIT, List.of("1", "2")));
        assertDoesNotThrow(() -> AmericanWheel.validateBetNumbers(BetType.STREET, List.of("00", "2", "3")));
        assertDoesNotThrow(() -> AmericanWheel.validateBetNumbers(BetType.CORNER, List.of("1", "2", "4", "5")));
        assertDoesNotThrow(() -> AmericanWheel.validateBetNumbers(BetType.TOP_LINE, List.of("0", "00", "1", "2", "3")));
        assertDoesNotThrow(() -> AmericanWheel.validateBetNumbers(BetType.SIX_LINE, List.of("1", "2", "3", "4", "5", "6")));
        assertDoesNotThrow(() -> AmericanWheel.validateBetNumbers(BetType.DOZEN, List.of("1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12")));
    }

    @Test
    void rejectsIllegalBetCombinations() {
        assertThrows(IllegalArgumentException.class,
                () -> AmericanWheel.validateBetNumbers(BetType.SPLIT, List.of("1", "36")));
        assertThrows(IllegalArgumentException.class,
                () -> AmericanWheel.validateBetNumbers(BetType.CORNER, List.of("3", "4", "6", "7")));
        assertThrows(IllegalArgumentException.class,
                () -> AmericanWheel.validateBetNumbers(BetType.TOP_LINE, List.of("0", "1", "2", "3", "4")));
    }

    @Test
    void provablyFairRngProducesUniformUnbiasedDistribution() {
        ProvablyFairRng rng = new ProvablyFairRng();
        String seed = rng.generateServerSeed();
        String hash = rng.sha256(seed);
        assertEquals(64, hash.length());

        int[] counts = new int[38];
        int trials = 3800;
        for (int i = 0; i < trials; i++) {
            int idx = rng.derivePocketIndex(seed, "test-client", i);
            assertTrue(idx >= 0 && idx < 38);
            counts[idx]++;
        }
        for (int count : counts) {
            assertTrue(count > 40 && count < 180, "Pocket count out of expected range: " + count);
        }
    }
}

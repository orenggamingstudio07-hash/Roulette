package com.casino.roulette.engine;

import com.casino.roulette.domain.BetType;
import com.casino.roulette.domain.PocketColor;

import java.util.*;

/**
 * Canonical American Roulette (double-zero, 38-pocket) wheel layout,
 * color mapping, and strict table-geometry bet validator.
 */
public final class AmericanWheel {

    public static final double THEORETICAL_RTP_PERCENT = 94.74;
    public static final double HOUSE_EDGE_PERCENT = 5.26;

    public static final List<String> WHEEL_ORDER = List.of(
            "0", "28", "9", "26", "30", "11", "7", "20", "32", "17",
            "5", "22", "34", "15", "3", "24", "36", "13", "1", "00",
            "27", "10", "25", "29", "12", "8", "19", "31", "18", "6",
            "21", "33", "16", "4", "23", "35", "14", "2"
    );

    public static final Set<String> RED_NUMBERS = Set.of(
            "1", "3", "5", "7", "9", "12", "14", "16", "18",
            "19", "21", "23", "25", "27", "30", "32", "34", "36"
    );

    public static final Set<String> BLACK_NUMBERS = Set.of(
            "2", "4", "6", "8", "10", "11", "13", "15", "17",
            "20", "22", "24", "26", "28", "29", "31", "33", "35"
    );

    private static final Set<String> TOP_LINE_SET = Set.of("0", "00", "1", "2", "3");

    private static final Set<Set<String>> ZERO_SPLITS = Set.of(
            Set.of("0", "00"),
            Set.of("0", "1"),
            Set.of("0", "2"),
            Set.of("00", "2"),
            Set.of("00", "3")
    );

    private static final Set<Set<String>> ZERO_STREETS = Set.of(
            Set.of("0", "1", "2"),
            Set.of("0", "00", "2"),
            Set.of("00", "2", "3")
    );

    private static final Map<String, Integer> POCKET_TO_INDEX = new HashMap<>();

    static {
        for (int i = 0; i < WHEEL_ORDER.size(); i++) {
            POCKET_TO_INDEX.put(WHEEL_ORDER.get(i), i);
        }
    }

    private AmericanWheel() {
    }

    public static int pocketCount() {
        return WHEEL_ORDER.size(); // 38
    }

    public static String getPocketAt(int index) {
        if (index < 0 || index >= WHEEL_ORDER.size()) {
            throw new IllegalArgumentException("Invalid wheel index: " + index);
        }
        return WHEEL_ORDER.get(index);
    }

    public static int getPocketIndex(String pocket) {
        Integer idx = POCKET_TO_INDEX.get(pocket);
        if (idx == null) {
            throw new IllegalArgumentException("Invalid American roulette pocket: " + pocket);
        }
        return idx;
    }

    public static boolean isValidPocket(String pocket) {
        return pocket != null && POCKET_TO_INDEX.containsKey(pocket);
    }

    public static PocketColor getColor(String pocket) {
        if ("0".equals(pocket) || "00".equals(pocket)) {
            return PocketColor.GREEN;
        }
        if (RED_NUMBERS.contains(pocket)) {
            return PocketColor.RED;
        }
        if (BLACK_NUMBERS.contains(pocket)) {
            return PocketColor.BLACK;
        }
        throw new IllegalArgumentException("Unknown pocket: " + pocket);
    }

    /**
     * Validates that the given numbers form a legal American Roulette bet of the specified BetType.
     * Returns a canonically ordered list of pocket strings.
     */
    public static List<String> validateBetNumbers(BetType betType, List<String> rawNumbers) {
        if (betType == null) {
            throw new IllegalArgumentException("Bet type is required");
        }
        if (rawNumbers == null || rawNumbers.isEmpty()) {
            throw new IllegalArgumentException("Bet numbers cannot be empty");
        }

        Set<String> unique = new LinkedHashSet<>();
        for (String num : rawNumbers) {
            String trimmed = num == null ? "" : num.trim();
            if (!isValidPocket(trimmed)) {
                throw new IllegalArgumentException("Invalid pocket in bet: " + num);
            }
            unique.add(trimmed);
        }

        if (unique.size() != betType.getExpectedNumberCount()) {
            throw new IllegalArgumentException(
                    betType + " requires exactly " + betType.getExpectedNumberCount() + " distinct numbers, got " + unique.size()
            );
        }

        boolean valid = switch (betType) {
            case STRAIGHT -> true;
            case SPLIT -> isValidSplit(unique);
            case STREET -> isValidStreet(unique);
            case CORNER -> isValidCorner(unique);
            case TOP_LINE -> unique.equals(TOP_LINE_SET);
            case SIX_LINE -> isValidSixLine(unique);
            case COLUMN -> isValidColumn(unique);
            case DOZEN -> isValidDozen(unique);
            case RED -> unique.equals(RED_NUMBERS);
            case BLACK -> unique.equals(BLACK_NUMBERS);
            case EVEN -> isAllMatching(unique, n -> n % 2 == 0);
            case ODD -> isAllMatching(unique, n -> n % 2 == 1);
            case LOW -> isAllMatching(unique, n -> n >= 1 && n <= 18);
            case HIGH -> isAllMatching(unique, n -> n >= 19 && n <= 36);
        };

        if (!valid) {
            throw new IllegalArgumentException("Illegal number combination for " + betType + ": " + unique);
        }

        return unique.stream()
                .sorted(Comparator.comparingInt(AmericanWheel::sortKey))
                .toList();
    }

    private static int sortKey(String pocket) {
        if ("0".equals(pocket)) return -2;
        if ("00".equals(pocket)) return -1;
        return Integer.parseInt(pocket);
    }

    private static List<Integer> toSortedInts(Set<String> pockets) {
        List<Integer> ints = new ArrayList<>(pockets.size());
        for (String p : pockets) {
            if ("0".equals(p) || "00".equals(p)) {
                return List.of();
            }
            ints.add(Integer.parseInt(p));
        }
        Collections.sort(ints);
        return ints;
    }

    private static boolean isValidSplit(Set<String> pockets) {
        if (ZERO_SPLITS.contains(pockets)) {
            return true;
        }
        List<Integer> nums = toSortedInts(pockets);
        if (nums.size() != 2) return false;
        int a = nums.get(0);
        int b = nums.get(1);
        // Horizontal neighbor on felt (same row, adjacent columns)
        if (b - a == 3) return true;
        // Vertical neighbor on felt (same column/street)
        return (a - 1) / 3 == (b - 1) / 3 && (b - a == 1);
    }

    private static boolean isValidStreet(Set<String> pockets) {
        if (ZERO_STREETS.contains(pockets)) {
            return true;
        }
        List<Integer> nums = toSortedInts(pockets);
        if (nums.size() != 3) return false;
        int first = nums.get(0);
        return (first - 1) % 3 == 0
                && nums.get(1) == first + 1
                && nums.get(2) == first + 2;
    }

    private static boolean isValidCorner(Set<String> pockets) {
        List<Integer> nums = toSortedInts(pockets);
        if (nums.size() != 4) return false;
        int n = nums.get(0);
        // Top-left of corner cannot be on top row (multiple of 3) or last column (> 32)
        if (n % 3 == 0 || n > 32) return false;
        return nums.get(1) == n + 1
                && nums.get(2) == n + 3
                && nums.get(3) == n + 4;
    }

    private static boolean isValidSixLine(Set<String> pockets) {
        List<Integer> nums = toSortedInts(pockets);
        if (nums.size() != 6) return false;
        int first = nums.get(0);
        if ((first - 1) % 3 != 0 || first > 31) return false;
        for (int i = 0; i < 6; i++) {
            if (nums.get(i) != first + i) return false;
        }
        return true;
    }

    private static boolean isValidColumn(Set<String> pockets) {
        List<Integer> nums = toSortedInts(pockets);
        if (nums.size() != 12) return false;
        int mod = nums.get(0) % 3;
        for (int i = 0; i < 12; i++) {
            int expected = (i * 3) + (mod == 0 ? 3 : mod);
            if (nums.get(i) != expected) return false;
        }
        return true;
    }

    private static boolean isValidDozen(Set<String> pockets) {
        List<Integer> nums = toSortedInts(pockets);
        if (nums.size() != 12) return false;
        int start = nums.get(0);
        if (start != 1 && start != 13 && start != 25) return false;
        for (int i = 0; i < 12; i++) {
            if (nums.get(i) != start + i) return false;
        }
        return true;
    }

    private static boolean isAllMatching(Set<String> pockets, java.util.function.IntPredicate predicate) {
        List<Integer> nums = toSortedInts(pockets);
        if (nums.size() != 18) return false;
        return nums.stream().allMatch(predicate::test);
    }
}

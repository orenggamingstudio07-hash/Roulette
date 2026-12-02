package com.casino.roulette.engine;

import org.springframework.stereotype.Component;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.util.HexFormat;

/**
 * Cryptographically secure Provably Fair RNG for 38-pocket American Roulette.
 * Uses SecureRandom for server seeds, SHA-256 for pre-spin commitment, and
 * HMAC-SHA256 with rejection sampling to eliminate modulo bias completely.
 */
@Component
public class ProvablyFairRng {

    private static final String HMAC_ALGORITHM = "HmacSHA256";
    private static final int POCKET_COUNT = AmericanWheel.pocketCount(); // 38
    // Largest multiple of 38 fitting in unsigned 64-bit space (Long.remainderUnsigned)
    private static final long MAX_UNBIASED_UNSIGNED;

    static {
        // 2^64 % 38 = 16; rejection threshold = 2^64 - 16
        long rem = Long.remainderUnsigned(-1L, POCKET_COUNT) + 1L;
        // More simply: -1L is 2^64 - 1. (2^64 - 1) % 38 = 15, so 2^64 % 38 = 16.
        // Any unsigned value >= (2^64 - 16) is rejected. In signed long, -16L is 2^64 - 16.
        MAX_UNBIASED_UNSIGNED = -1L - Long.remainderUnsigned(-1L, POCKET_COUNT);
    }

    private final SecureRandom secureRandom = new SecureRandom();
    private final HexFormat hexFormat = HexFormat.of();

    public String generateServerSeed() {
        byte[] bytes = new byte[32];
        secureRandom.nextBytes(bytes);
        return hexFormat.formatHex(bytes);
    }

    public String sha256(String input) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hash = digest.digest(input.getBytes(StandardCharsets.UTF_8));
            return hexFormat.formatHex(hash);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 unavailable", e);
        }
    }

    /**
     * Deterministically derives an unbiased pocket index [0..37] from
     * (serverSeed, clientSeed, nonce) using HMAC-SHA256 + rejection sampling.
     */
    public int derivePocketIndex(String serverSeed, String clientSeed, long nonce) {
        int counter = 0;
        while (true) {
            String message = clientSeed + ":" + nonce + (counter == 0 ? "" : ":" + counter);
            byte[] hmac = hmacSha256(serverSeed, message);

            // Inspect up to 4 64-bit chunks from the 32-byte HMAC
            for (int offset = 0; offset <= hmac.length - 8; offset += 8) {
                long unsignedVal = ByteBuffer.wrap(hmac, offset, 8).getLong();
                // Reject values in the tail bucket to guarantee uniform distribution over 0..37
                if (Long.compareUnsigned(unsignedVal, MAX_UNBIASED_UNSIGNED) < 0) {
                    return (int) Long.remainderUnsigned(unsignedVal, POCKET_COUNT);
                }
            }
            counter++;
        }
    }

    private byte[] hmacSha256(String secret, String message) {
        try {
            Mac mac = Mac.getInstance(HMAC_ALGORITHM);
            SecretKeySpec keySpec = new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), HMAC_ALGORITHM);
            mac.init(keySpec);
            return mac.doFinal(message.getBytes(StandardCharsets.UTF_8));
        } catch (Exception e) {
            throw new IllegalStateException("HMAC-SHA256 computation failed", e);
        }
    }
}

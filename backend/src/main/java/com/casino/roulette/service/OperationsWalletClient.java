package com.casino.roulette.service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestClientResponseException;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.ObjectMapper;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Duration;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Server-to-server HTTP client for the Operations internal wallet API:
 * - opType 2051: POST /api/v1/wallet/balance
 * - opType 2052: POST /api/v1/wallet/credit-transfer
 *
 * Implements idempotent retries (same tranid) on timeouts/502/ERR-0020/ERR-0021,
 * session expiry detection (ERR-0011/0012/0013), business refusal handling,
 * and aborted-round refunds (game_type: "refund", ttype: 2).
 */
@Service
public class OperationsWalletClient {

    private static final ParameterizedTypeReference<Map<String, Object>> MAP_TYPE =
            new ParameterizedTypeReference<>() {};
    private static final Pattern ERR_CODE_PATTERN = Pattern.compile("\\b(ERR-\\d{4})\\b", Pattern.CASE_INSENSITIVE);
    private static final int MAX_TRANSIENT_ATTEMPTS = 3;

    private final RestClient restClient;
    private final boolean enabled;
    private final String baseUrl;
    private final String internalKey;
    private final ObjectMapper objectMapper;

    @Autowired
    public OperationsWalletClient(
            @Value("${operations.wallet.enabled:false}") boolean enabled,
            @Value("${operations.wallet.base-url:}") String baseUrl,
            @Value("${operations.wallet.internal-key:}") String internalKey,
            @Value("${operations.wallet.connect-timeout-ms:5000}") long connectTimeoutMs,
            @Value("${operations.wallet.read-timeout-ms:12000}") long readTimeoutMs,
            ObjectMapper objectMapper
    ) {
        SimpleClientHttpRequestFactory requestFactory = new SimpleClientHttpRequestFactory();
        requestFactory.setConnectTimeout(Duration.ofMillis(Math.max(1000L, connectTimeoutMs)));
        requestFactory.setReadTimeout(Duration.ofMillis(Math.max(1000L, readTimeoutMs)));

        String normalizedBase = baseUrl == null ? "" : baseUrl.trim().replaceAll("/+$", "");
        this.enabled = enabled;
        this.baseUrl = normalizedBase;
        this.restClient = RestClient.builder()
                .baseUrl(normalizedBase)
                .requestFactory(requestFactory)
                .build();
        this.internalKey = internalKey == null ? "" : internalKey.trim();
        this.objectMapper = objectMapper;
    }

    public boolean isEnabled() {
        return enabled;
    }

    public boolean isConfigured() {
        return enabled && !baseUrl.isBlank() && !internalKey.isBlank();
    }

    /**
     * Fetches initial authoritative balance (opType 2051).
     */
    public BigDecimal fetchBalance(String token, String partnerCode) {
        requireConfigured();
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("token", token);
        body.put("partner_code", partnerCode);

        Map<String, Object> response = postJsonWithRetry("/api/v1/wallet/balance", body, 2);
        return extractAuthoritativeBalance(response, "Wallet balance lookup failed");
    }

    /**
     * Executes atomic bet/win settlement via credit-transfer (opType 2052),
     * retrying with the exact same tranid on network timeouts / 502 / ERR-0020 / ERR-0021.
     */
    public BigDecimal creditTransfer(
            String token,
            String partnerCode,
            String userId,
            String gid,
            BigDecimal bet,
            BigDecimal win,
            String gameType,
            String tranId,
            int ttype,
            String roundId
    ) {
        requireConfigured();
        Map<String, Object> body = new LinkedHashMap<>();
        if (token != null && !token.isBlank()) {
            body.put("token", token);
        }
        if (partnerCode != null && !partnerCode.isBlank()) {
            body.put("partner_code", partnerCode);
        }
        if ((token == null || token.isBlank()) && userId != null && !userId.isBlank()) {
            body.put("user_id", userId);
        }
        body.put("gid", parseGidValue(gid));
        body.put("bet", bet.setScale(2, RoundingMode.HALF_UP));
        body.put("win", win.setScale(2, RoundingMode.HALF_UP));
        body.put("game_type", gameType);
        body.put("tranid", tranId);
        body.put("ttype", ttype);
        body.put("roundid", roundId);

        Map<String, Object> response = postJsonWithRetry("/api/v1/wallet/credit-transfer", body, MAX_TRANSIENT_ATTEMPTS);
        return extractAuthoritativeBalance(response, "Wallet credit transfer failed");
    }

    /**
     * Reverses a debited bet for an aborted round (game_type: "refund", ttype: 2).
     */
    public BigDecimal refundTransfer(
            String token,
            String partnerCode,
            String userId,
            String gid,
            BigDecimal bet,
            String roundId
    ) {
        String gidPart = (gid != null && !gid.isBlank()) ? gid.trim() : "0";
        String refundTranId = gidPart + "-" + roundId + "-refund";
        return creditTransfer(
                token,
                partnerCode,
                userId,
                gid,
                bet,
                BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP),
                "refund",
                refundTranId,
                2,
                roundId
        );
    }

    private void requireConfigured() {
        if (!enabled) {
            throw new IllegalStateException("Operations wallet integration is disabled (OPS_ENABLED=false).");
        }
        if (baseUrl.isBlank()) {
            throw new IllegalStateException("Operations OPERATIONS_API_URL is not configured on the game backend.");
        }
        if (internalKey.isBlank()) {
            throw new IllegalStateException("Operations INTERNAL_SERVICE_KEY is not configured on the game backend.");
        }
    }

    private Map<String, Object> postJsonWithRetry(String path, Map<String, Object> body, int maxAttempts) {
        RuntimeException lastTransient = null;
        for (int attempt = 1; attempt <= maxAttempts; attempt++) {
            try {
                Map<String, Object> res = restClient.post()
                        .uri(path)
                        .header(HttpHeaders.CONTENT_TYPE, MediaType.APPLICATION_JSON_VALUE)
                        .header("X-Internal-Key", internalKey)
                        .body(body)
                        .retrieve()
                        .body(MAP_TYPE);
                if (res == null) {
                    throw new WalletTransientException("ERR-0020", "Empty response from operations wallet service.");
                }
                Object statusVal = res.get("status");
                boolean ok = Boolean.TRUE.equals(statusVal) || "true".equalsIgnoreCase(String.valueOf(statusVal));
                if (!ok) {
                    String errText = extractErrorText(res, "Operations wallet request refused");
                    String errCode = extractErrorCode(res, errText);
                    if (isTransientErrorCode(errCode)) {
                        throw new WalletTransientException(errCode, errText);
                    }
                    classifyAndThrowFailure(400, errCode, errText);
                }
                return res;
            } catch (WalletTransientException ex) {
                lastTransient = ex;
            } catch (RestClientResponseException ex) {
                int code = ex.getStatusCode().value();
                Map<String, Object> parsed = parseJsonSafe(ex.getResponseBodyAsString());
                String errText = extractErrorText(parsed, ex.getResponseBodyAsString());
                String errCode = extractErrorCode(parsed, errText);

                if (code == 502 || code == 503 || code == 504 || isTransientErrorCode(errCode)) {
                    lastTransient = new WalletTransientException(
                            errCode != null ? errCode : "ERR-0021",
                            errText == null || errText.isBlank() ? "Temporary operations gateway error (" + code + ")" : errText
                    );
                } else {
                    classifyAndThrowFailure(code, errCode, errText);
                }
            } catch (RestClientException ex) {
                lastTransient = new WalletTransientException("ERR-0020", "Operations wallet timeout/unreachable: " + ex.getMessage());
            }

            if (attempt < maxAttempts) {
                try {
                    Thread.sleep(250L * attempt);
                } catch (InterruptedException ie) {
                    Thread.currentThread().interrupt();
                    break;
                }
            }
        }
        throw lastTransient != null
                ? lastTransient
                : new WalletTransientException("ERR-0020", "Operations wallet request timed out.");
    }

    private void classifyAndThrowFailure(int httpStatus, String errCode, String errText) {
        String msg = (errText == null || errText.isBlank()) ? "Operations wallet request failed" : errText;
        if (httpStatus == 401 || httpStatus == 403 || isSessionExpiredCode(errCode, msg)) {
            throw new WalletSessionExpiredException(errCode != null ? errCode : "ERR-0011", msg);
        }
        throw new WalletBusinessRefusalException(errCode, msg);
    }

    private BigDecimal extractAuthoritativeBalance(Map<String, Object> response, String fallbackError) {
        Object statusVal = response.get("status");
        boolean ok = Boolean.TRUE.equals(statusVal) || "true".equalsIgnoreCase(String.valueOf(statusVal));
        Object msgVal = response.get("message");

        if (!ok) {
            String errMsg = msgVal != null ? String.valueOf(msgVal) : String.valueOf(response.getOrDefault("error", fallbackError));
            classifyAndThrowFailure(400, extractErrorCode(response, errMsg), errMsg);
        }

        if (msgVal instanceof Number num) {
            return BigDecimal.valueOf(num.doubleValue()).setScale(2, RoundingMode.HALF_UP);
        }
        if (msgVal != null) {
            try {
                return new BigDecimal(String.valueOf(msgVal).trim()).setScale(2, RoundingMode.HALF_UP);
            } catch (NumberFormatException ignored) {
                // Fall through if message is non-numeric
            }
        }
        throw new IllegalStateException("Operations wallet response missing numeric balance in 'message': " + response);
    }

    private Map<String, Object> parseJsonSafe(String raw) {
        if (raw == null || raw.isBlank()) return Map.of();
        try {
            return objectMapper.readValue(raw, new TypeReference<>() {});
        } catch (Exception ignored) {
            return Map.of();
        }
    }

    private String extractErrorText(Map<String, Object> map, String fallback) {
        if (map != null) {
            Object msg = map.get("message");
            if (msg != null && !String.valueOf(msg).isBlank()) return String.valueOf(msg);
            Object err = map.get("error");
            if (err != null && !String.valueOf(err).isBlank()) return String.valueOf(err);
        }
        return fallback;
    }

    private String extractErrorCode(Map<String, Object> map, String text) {
        if (map != null) {
            Object c = map.get("code");
            if (c != null && !String.valueOf(c).isBlank()) {
                return String.valueOf(c).trim().toUpperCase();
            }
        }
        if (text != null) {
            Matcher m = ERR_CODE_PATTERN.matcher(text);
            if (m.find()) {
                return m.group(1).toUpperCase();
            }
        }
        return null;
    }

    private boolean isTransientErrorCode(String code) {
        return "ERR-0020".equalsIgnoreCase(code)
                || "ERR-0021".equalsIgnoreCase(code)
                || "0020".equalsIgnoreCase(code)
                || "0021".equalsIgnoreCase(code);
    }

    private boolean isSessionExpiredCode(String code, String msg) {
        if ("ERR-0011".equalsIgnoreCase(code) || "ERR-0012".equalsIgnoreCase(code) || "ERR-0013".equalsIgnoreCase(code)) {
            return true;
        }
        if (msg == null) return false;
        String lower = msg.toLowerCase();
        return lower.contains("err-0011")
                || lower.contains("err-0012")
                || lower.contains("err-0013")
                || lower.contains("session expired")
                || lower.contains("invalid session")
                || lower.contains("token expired")
                || lower.contains("invalid token");
    }

    private Object parseGidValue(String gid) {
        if (gid == null || gid.isBlank()) return 0L;
        String trimmed = gid.trim();
        try {
            return Long.parseLong(trimmed);
        } catch (NumberFormatException e) {
            return trimmed;
        }
    }

    public static class WalletSessionExpiredException extends RuntimeException {
        private final String errorCode;

        public WalletSessionExpiredException(String errorCode, String message) {
            super(message);
            this.errorCode = errorCode;
        }

        public String getErrorCode() {
            return errorCode;
        }
    }

    public static class WalletBusinessRefusalException extends RuntimeException {
        private final String errorCode;

        public WalletBusinessRefusalException(String errorCode, String message) {
            super(message);
            this.errorCode = errorCode;
        }

        public String getErrorCode() {
            return errorCode;
        }
    }

    public static class WalletTransientException extends RuntimeException {
        private final String errorCode;

        public WalletTransientException(String errorCode, String message) {
            super(message);
            this.errorCode = errorCode;
        }

        public String getErrorCode() {
            return errorCode;
        }
    }
}

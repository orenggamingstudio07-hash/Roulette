package com.casino.roulette.controller;

import com.casino.roulette.service.OperationsWalletClient.WalletBusinessRefusalException;
import com.casino.roulette.service.OperationsWalletClient.WalletSessionExpiredException;
import com.casino.roulette.service.OperationsWalletClient.WalletTransientException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.servlet.resource.NoResourceFoundException;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.NoSuchElementException;

@RestControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(WalletSessionExpiredException.class)
    public ResponseEntity<Map<String, Object>> handleSessionExpired(WalletSessionExpiredException ex) {
        Map<String, Object> body = new LinkedHashMap<>(errorBody(HttpStatus.UNAUTHORIZED, ex.getMessage()));
        body.put("sessionExpired", true);
        if (ex.getErrorCode() != null) body.put("code", ex.getErrorCode());
        return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(body);
    }

    @ExceptionHandler(WalletBusinessRefusalException.class)
    public ResponseEntity<Map<String, Object>> handleBusinessRefusal(WalletBusinessRefusalException ex) {
        Map<String, Object> body = new LinkedHashMap<>(errorBody(HttpStatus.BAD_REQUEST, ex.getMessage()));
        if (ex.getErrorCode() != null) body.put("code", ex.getErrorCode());
        return ResponseEntity.badRequest().body(body);
    }

    @ExceptionHandler(WalletTransientException.class)
    public ResponseEntity<Map<String, Object>> handleTransientWalletError(WalletTransientException ex) {
        Map<String, Object> body = new LinkedHashMap<>(errorBody(HttpStatus.BAD_GATEWAY, ex.getMessage()));
        body.put("retryable", true);
        if (ex.getErrorCode() != null) body.put("code", ex.getErrorCode());
        return ResponseEntity.status(HttpStatus.BAD_GATEWAY).body(body);
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<Map<String, Object>> handleBadRequest(IllegalArgumentException ex) {
        return ResponseEntity.badRequest().body(errorBody(HttpStatus.BAD_REQUEST, ex.getMessage()));
    }

    @ExceptionHandler(IllegalStateException.class)
    public ResponseEntity<Map<String, Object>> handleConflict(IllegalStateException ex) {
        return ResponseEntity.status(HttpStatus.CONFLICT).body(errorBody(HttpStatus.CONFLICT, ex.getMessage()));
    }

    @ExceptionHandler(NoSuchElementException.class)
    public ResponseEntity<Map<String, Object>> handleNotFound(NoSuchElementException ex) {
        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(errorBody(HttpStatus.NOT_FOUND, ex.getMessage()));
    }

    @ExceptionHandler(NoResourceFoundException.class)
    public ResponseEntity<Map<String, Object>> handleNoResource(NoResourceFoundException ex) {
        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(errorBody(HttpStatus.NOT_FOUND, ex.getMessage()));
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<Map<String, Object>> handleValidation(MethodArgumentNotValidException ex) {
        String msg = ex.getBindingResult().getFieldErrors().stream()
                .findFirst()
                .map(err -> err.getField() + ": " + err.getDefaultMessage())
                .orElse("Validation error");
        return ResponseEntity.badRequest().body(errorBody(HttpStatus.BAD_REQUEST, msg));
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<Map<String, Object>> handleUnreadableBody(HttpMessageNotReadableException ex) {
        return ResponseEntity.badRequest().body(errorBody(HttpStatus.BAD_REQUEST, "Invalid request payload"));
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<Map<String, Object>> handleUnexpected(Exception ex) {
        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(errorBody(HttpStatus.INTERNAL_SERVER_ERROR, ex.getMessage()));
    }

    private Map<String, Object> errorBody(HttpStatus status, String message) {
        return Map.of(
                "status", status.value(),
                "error", status.getReasonPhrase(),
                "message", message == null ? "Unexpected error" : message,
                "timestamp", Instant.now().toString()
        );
    }
}

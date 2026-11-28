package com.medicare.auth.service;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.time.Duration;
import java.time.Instant;
import java.util.concurrent.ConcurrentHashMap;

/** Basic brute-force protection: 5 wrong passwords lock that e-mail for 15 minutes (kept in memory). */
@Service
public class LoginAttemptService {
    private static final int MAX_FAILURES = 5;
    private static final Duration LOCK = Duration.ofMinutes(15);

    private record Entry(int failures, Instant lockedUntil) {}

    private final ConcurrentHashMap<String, Entry> attempts = new ConcurrentHashMap<>();

    public void assertNotLocked(String key) {
        Entry e = attempts.get(key);
        if (e != null && e.lockedUntil() != null) {
            if (e.lockedUntil().isAfter(Instant.now())) {
                long mins = Math.max(1, Duration.between(Instant.now(), e.lockedUntil()).toMinutes() + 1);
                throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS,
                        "Too many failed attempts. Try again in " + mins + " minute(s)");
            }
            attempts.remove(key);
        }
    }

    public void failed(String key) {
        attempts.merge(key, new Entry(1, null), (old, ignored) -> {
            int n = old.failures() + 1;
            return new Entry(n, n >= MAX_FAILURES ? Instant.now().plus(LOCK) : null);
        });
    }

    public void succeeded(String key) {
        attempts.remove(key);
    }

    public void clear(String key) {
        attempts.remove(key);
    }
}

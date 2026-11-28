package com.medicare.billing.security;

public record AuthUser(Long id, String email, String name, String role) {}

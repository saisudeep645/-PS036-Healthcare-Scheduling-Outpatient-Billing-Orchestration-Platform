package com.medicare.auth.security;

public record AuthUser(Long id, String email, String name, String role) {}

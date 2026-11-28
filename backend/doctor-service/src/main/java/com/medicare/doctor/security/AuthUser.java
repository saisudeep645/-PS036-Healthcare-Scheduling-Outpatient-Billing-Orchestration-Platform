package com.medicare.doctor.security;

public record AuthUser(Long id, String email, String name, String role) {}

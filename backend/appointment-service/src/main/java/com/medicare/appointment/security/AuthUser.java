package com.medicare.appointment.security;

public record AuthUser(Long id, String email, String name, String role) {}

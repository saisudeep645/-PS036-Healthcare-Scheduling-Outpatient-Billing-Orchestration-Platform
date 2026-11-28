package com.medicare.auth.dto;

import io.swagger.v3.oas.annotations.media.Schema;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

public record RegisterRequest(
        @NotBlank @Schema(example = "Rahul Verma") String name,
        @NotBlank @Email @Schema(example = "patient1@medicare.test") String email,
        @NotBlank @Schema(example = "Test@1234") @Pattern(regexp = "^(?=.*[A-Za-z])(?=.*\\d).{8,}$",
                message = "must be at least 8 characters and include a letter and a number") String password) {}

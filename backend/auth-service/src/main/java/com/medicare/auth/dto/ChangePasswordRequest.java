package com.medicare.auth.dto;

import io.swagger.v3.oas.annotations.media.Schema;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

public record ChangePasswordRequest(
        @NotBlank @Schema(example = "Test@1234") String currentPassword,
        @NotBlank @Schema(example = "NewPass@5678") @Pattern(regexp = "^(?=.*[A-Za-z])(?=.*\\d).{8,}$",
                message = "must be at least 8 characters and include a letter and a number") String newPassword) {}

package com.medicare.auth.dto;

import io.swagger.v3.oas.annotations.media.Schema;

import com.medicare.auth.model.Role;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

public record UserRequest(
        @NotBlank @Schema(example = "Anita Facility") String name,
        @NotBlank @Email @Schema(example = "facility@medicare.test") String email,
        @NotBlank @Schema(example = "Test@1234") @Pattern(regexp = "^(?=.*[A-Za-z])(?=.*\\d).{8,}$",
                message = "must be at least 8 characters and include a letter and a number") String password,
        @NotNull @Schema(example = "FACILITY_ADMIN", description = "PATIENT, DOCTOR, RECEPTIONIST, FACILITY_ADMIN, BILLING, FINANCE_MANAGER, ADMIN, SUPER_ADMIN") Role role) {}

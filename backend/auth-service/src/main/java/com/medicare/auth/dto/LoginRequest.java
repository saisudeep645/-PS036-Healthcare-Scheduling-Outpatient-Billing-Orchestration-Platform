package com.medicare.auth.dto;

import io.swagger.v3.oas.annotations.media.Schema;

import jakarta.validation.constraints.NotBlank;

public record LoginRequest(@NotBlank @Schema(example = "superadmin@medicare.com") String email, @NotBlank @Schema(example = "McABicAD5Mu1#26") String password) {}

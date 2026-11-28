package com.medicare.appointment.dto;

import io.swagger.v3.oas.annotations.media.Schema;

import jakarta.validation.constraints.NotNull;

public record RescheduleRequest(@NotNull @Schema(example = "2") Long newSlotId) {}

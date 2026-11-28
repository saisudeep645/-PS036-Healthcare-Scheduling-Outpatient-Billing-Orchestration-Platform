package com.medicare.doctor.dto;

import io.swagger.v3.oas.annotations.media.Schema;

import jakarta.validation.constraints.NotNull;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

/**
 * Adds every slot between startTime and endTime, cut into slotMinutes-long pieces (default 30).
 * Optional recurring schedule: set untilDate (max 90 days) and weekdays (ISO numbers, 1 = Monday ... 7 = Sunday)
 * to repeat the same hours on those days; leave them empty for a single day.
 */
public record AvailabilityRequest(
        @NotNull @Schema(example = "2026-11-30") LocalDate date,
        @NotNull @Schema(example = "09:00:00") LocalTime startTime,
        @NotNull @Schema(example = "12:00:00") LocalTime endTime,
        @Schema(example = "30") Integer slotMinutes,
        @Schema(example = "2026-12-04") LocalDate untilDate,
        @Schema(example = "[1,2,3,4,5]") List<Integer> weekdays) {}

package com.medicare.appointment.dto;

import io.swagger.v3.oas.annotations.media.Schema;

import jakarta.validation.constraints.Size;

public record MedicineDto(@Size(max = 150) @Schema(example = "Amlodipine") String name, @Size(max = 80) @Schema(example = "5 mg") String dosage,
                          @Size(max = 80) @Schema(example = "Once daily, morning") String frequency, @Size(max = 80) @Schema(example = "30 days") String duration,
                          @Size(max = 300) @Schema(example = "After food") String instructions) {}

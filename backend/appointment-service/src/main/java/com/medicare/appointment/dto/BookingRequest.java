package com.medicare.appointment.dto;

import io.swagger.v3.oas.annotations.media.Schema;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/**
 * Patients send slotId, consultationMode (ONLINE / OFFLINE, default OFFLINE) and optionally a concern + notes.
 * Staff must also name the patient they are booking for.
 */
public record BookingRequest(@NotNull @Schema(example = "1") Long slotId, @Schema(description = "Staff only: id of the patient being booked for", example = "1") Long patientId, @Schema(example = "Rahul Verma", description = "Staff only") String patientName, @Schema(example = "patient1@medicare.test", description = "Staff only") String patientEmail,
                             @Size(max = 500) @Schema(example = "First visit") String notes, @Schema(example = "OFFLINE", description = "ONLINE or OFFLINE") String consultationMode, @Size(max = 300) @Schema(example = "Chest pain on exertion") String concern) {}

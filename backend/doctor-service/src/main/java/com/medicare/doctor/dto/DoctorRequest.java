package com.medicare.doctor.dto;

import io.swagger.v3.oas.annotations.media.Schema;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;

/** The last six fields are optional; when omitted on update the stored value is kept. */
public record DoctorRequest(
        @NotBlank @Schema(example = "Dr. Anil Sharma") String name,
        @NotBlank @Email @Schema(example = "doctor1@medicare.test") String email,
        @NotBlank @Schema(example = "Cardiology") String specialization,
        @Schema(example = "MD, DM Cardiology") String qualification,
        @Schema(example = "MediCare Heart Centre") String facility,
        @Schema(example = "9876500001") String phone,
        @NotNull @DecimalMin("0") @Schema(example = "800") BigDecimal consultationFee,
        @Schema(example = "1") Long hospitalId,
        @DecimalMin("0") @Schema(example = "600") BigDecimal onlineFee,
        @Schema(example = "ONLINE,OFFLINE") String consultationModes,
        @Schema(example = "18") Integer experienceYears,
        @Schema(example = "English, Hindi, Telugu") String languages,
        @Schema(example = "Interventional cardiologist.") String about) {}

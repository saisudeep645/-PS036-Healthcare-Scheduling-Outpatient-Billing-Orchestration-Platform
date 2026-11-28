package com.medicare.doctor.dto;

import io.swagger.v3.oas.annotations.media.Schema;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record HospitalRequest(
        @NotBlank @Schema(example = "MediCare Heart Centre") String name,
        @Schema(example = "Super-speciality Hospital") String type,
        @Schema(example = "Plot 12, Benz Circle, MG Road") String address,
        @Schema(example = "Benz Circle") String area,
        @NotBlank @Schema(example = "Vijayawada") String city,
        @Schema(example = "Andhra Pradesh") String state,
        @Schema(example = "520010") String pincode,
        @NotNull @Schema(example = "16.4985") Double latitude,
        @NotNull @Schema(example = "80.6525") Double longitude,
        @Schema(example = "0866-2400100") String phone,
        @Schema(example = "4.8") Double rating,
        @Schema(example = "true") Boolean emergency24x7,
        @Schema(example = "Open 24 hours") String openHours,
        @Schema(example = "Cardiology,Orthopedics,General Medicine") String specialties,
        @Schema(example = "24x7 cath lab, ICU and emergency cardiac response.") String about) {}

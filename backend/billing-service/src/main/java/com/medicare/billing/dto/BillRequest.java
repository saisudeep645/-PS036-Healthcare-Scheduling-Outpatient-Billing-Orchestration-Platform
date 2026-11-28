package com.medicare.billing.dto;

import io.swagger.v3.oas.annotations.media.Schema;

import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.math.BigDecimal;

@Data
public class BillRequest {
    @NotNull @Schema(example = "1") private Long appointmentId;
    @NotNull @Schema(example = "1") private Long patientId;
    @Schema(example = "Rahul Verma") private String patientName;
    @Schema(example = "patient1@medicare.test") private String patientEmail;
    @Schema(example = "Dr. Anil Sharma") private String doctorName;
    @NotNull @Schema(example = "800") private BigDecimal consultationFee;
    @Schema(example = "150") private BigDecimal additionalCharges;
    @Schema(example = "50") private BigDecimal discount;
}

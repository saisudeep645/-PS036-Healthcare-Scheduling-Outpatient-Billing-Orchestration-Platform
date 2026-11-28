package com.medicare.appointment.dto;

import java.math.BigDecimal;

public record BillCreateRequest(Long appointmentId, Long patientId, String patientName, String patientEmail,
                                String doctorName, BigDecimal consultationFee, BigDecimal additionalCharges,
                                BigDecimal discount) {}

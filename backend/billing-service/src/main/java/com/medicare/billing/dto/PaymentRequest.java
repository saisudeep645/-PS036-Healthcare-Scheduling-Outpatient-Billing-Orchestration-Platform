package com.medicare.billing.dto;

import io.swagger.v3.oas.annotations.media.Schema;

import com.medicare.billing.model.PaymentStatus;
import jakarta.validation.constraints.NotNull;

public record PaymentRequest(@NotNull @Schema(example = "PAID") PaymentStatus paymentStatus, @Schema(example = "UPI", description = "e.g. UPI, CARD, CASH, NET_BANKING") String paymentMethod) {}

package com.medicare.billing.dto;

import io.swagger.v3.oas.annotations.media.Schema;

import java.math.BigDecimal;

public record AdjustRequest(@Schema(example = "200") BigDecimal additionalCharges, @Schema(example = "100") BigDecimal discount) {}

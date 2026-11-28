package com.medicare.appointment.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;

public record SlotInfo(Long slotId, Long doctorId, String doctorName, String doctorEmail, String specialization,
                       String facility, BigDecimal consultationFee, LocalDate date, LocalTime startTime,
                       LocalTime endTime, Long hospitalId, BigDecimal onlineFee, String consultationModes) {}

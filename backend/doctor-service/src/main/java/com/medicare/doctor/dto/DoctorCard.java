package com.medicare.doctor.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/** Public view of a doctor (no email / phone) used on the hospital pages. */
public record DoctorCard(Long id, String name, String specialization, String qualification, String facility,
                         Long hospitalId, BigDecimal consultationFee, BigDecimal onlineFee, String consultationModes,
                         Integer experienceYears, Double rating, Integer reviewCount, String languages, String about,
                         LocalDateTime nextAvailable) {}

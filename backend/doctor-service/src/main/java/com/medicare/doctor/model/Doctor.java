package com.medicare.doctor.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;

@Entity
@Table(name = "doctors")
@Getter @Setter @NoArgsConstructor
public class Doctor {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String name;

    /** Must match the doctor's login email in auth-service; links the profile to the DOCTOR user. */
    @Column(nullable = false, unique = true)
    private String email;

    @Column(nullable = false)
    private String specialization;

    private String qualification;

    /** Hospital name (kept for backwards compatibility and display). */
    private String facility;
    private String phone;

    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal consultationFee;

    private boolean active = true;

    // ---- discovery / real-world fields (nullable so existing rows keep working) ----
    private Long hospitalId;

    /** Fee for a video consultation. Falls back to consultationFee when null. */
    @Column(precision = 10, scale = 2)
    private BigDecimal onlineFee;

    /** Comma separated: ONLINE, OFFLINE. Null is treated as both. */
    private String consultationModes;

    private Integer experienceYears;
    private Double rating;
    private Integer reviewCount;
    private String languages;

    @Column(length = 500)
    private String about;
}

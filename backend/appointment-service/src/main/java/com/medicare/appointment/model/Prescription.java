package com.medicare.appointment.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

/** The medical receipt / prescription a doctor issues after an ONLINE or OFFLINE consultation. */
@Entity
@Table(name = "prescriptions")
@Getter @Setter @NoArgsConstructor
public class Prescription {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true)
    private Long appointmentId;

    /** Human readable receipt number, e.g. RX-2026-000012. */
    private String receiptNo;

    private Long patientId;
    private String patientName;
    private String patientEmail;

    private Long doctorId;
    private String doctorName;
    private String doctorEmail;
    private String specialization;
    private String facility;
    private Long hospitalId;

    private String consultationMode;
    private LocalDateTime consultationTime;

    @Column(length = 1000) private String diagnosis;

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "prescription_medicines", joinColumns = @JoinColumn(name = "prescription_id"))
    private List<Medicine> medicines = new ArrayList<>();

    @Column(length = 500) private String tests;
    @Column(length = 1000) private String advice;
    private LocalDate followUpDate;

    private LocalDateTime issuedAt = LocalDateTime.now();
    /** Set when the prescription was successfully e-mailed to the patient. */
    private LocalDateTime emailedAt;
}

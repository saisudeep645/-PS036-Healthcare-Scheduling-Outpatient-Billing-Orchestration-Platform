package com.medicare.appointment.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "appointments")
@Getter @Setter @NoArgsConstructor
public class Appointment {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false) private Long patientId;
    private String patientName;
    private String patientEmail;

    @Column(nullable = false) private Long doctorId;
    private String doctorName;
    private String doctorEmail;
    private String specialization;
    private String facility;
    private Long hospitalId;

    @Column(nullable = false) private Long slotId;
    @Column(nullable = false) private LocalDateTime appointmentTime;
    @Column(precision = 10, scale = 2) private BigDecimal fee;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private AppointmentStatus status = AppointmentStatus.BOOKED;

    /** ONLINE (video consultation) or OFFLINE (visit the hospital). Rows created before this field existed are null = OFFLINE. */
    private String consultationMode = "OFFLINE";

    /** Video room for ONLINE consultations; shared by patient and doctor. */
    @Column(length = 300) private String meetingLink;

    /** What the patient is visiting for (disease / symptoms). */
    @Column(length = 300) private String concern;

    @Column(length = 500) private String notes;
    private String bookedBy;
    private LocalDateTime createdAt = LocalDateTime.now();
}

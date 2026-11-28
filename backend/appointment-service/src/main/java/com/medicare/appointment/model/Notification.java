package com.medicare.appointment.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

/** In-app notification (bell icon). The same events are also e-mailed when SMTP is configured. */
@Entity
@Table(name = "notifications", indexes = @Index(columnList = "userEmail"))
@Getter @Setter @NoArgsConstructor
public class Notification {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false) private String userEmail;
    private String type;                       // BOOKING, CANCELLED, RESCHEDULED, PRESCRIPTION ...
    private String title;
    @Column(length = 1000) private String message;
    private Long appointmentId;
    private boolean seen = false;
    private LocalDateTime createdAt = LocalDateTime.now();
}

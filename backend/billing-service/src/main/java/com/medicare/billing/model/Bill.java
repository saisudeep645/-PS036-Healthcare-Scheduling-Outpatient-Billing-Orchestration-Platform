package com.medicare.billing.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "bills")
@Getter @Setter @NoArgsConstructor
public class Bill {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true)
    private Long appointmentId;

    private Long patientId;
    private String patientName;
    private String patientEmail;
    private String doctorName;

    @Column(precision = 12, scale = 2) private BigDecimal consultationFee = BigDecimal.ZERO;
    @Column(precision = 12, scale = 2) private BigDecimal additionalCharges = BigDecimal.ZERO;
    @Column(precision = 12, scale = 2) private BigDecimal discount = BigDecimal.ZERO;
    @Column(precision = 12, scale = 2) private BigDecimal tax = BigDecimal.ZERO;
    /** Final payable amount = (fee + charges - discount) + tax. */
    @Column(precision = 12, scale = 2) private BigDecimal amount = BigDecimal.ZERO;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private PaymentStatus paymentStatus = PaymentStatus.PENDING;

    private String paymentMethod;
    private LocalDateTime paidAt;
    private LocalDateTime createdAt = LocalDateTime.now();
}

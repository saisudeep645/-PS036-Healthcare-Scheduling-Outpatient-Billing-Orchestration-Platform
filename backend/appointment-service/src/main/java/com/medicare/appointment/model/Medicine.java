package com.medicare.appointment.model;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** One line of a prescription. */
@Embeddable
@Getter @Setter @NoArgsConstructor @AllArgsConstructor
public class Medicine {
    @Column(length = 150) private String name;
    @Column(length = 80) private String dosage;       // e.g. "500 mg"
    @Column(length = 80) private String frequency;    // e.g. "1-0-1 after food"
    @Column(length = 80) private String duration;     // e.g. "5 days"
    @Column(length = 300) private String instructions;
}

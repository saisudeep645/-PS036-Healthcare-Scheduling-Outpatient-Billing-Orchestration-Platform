package com.medicare.doctor.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** A hospital / clinic that patients can discover by rating, distance, speciality or disease. */
@Entity
@Table(name = "hospitals")
@Getter @Setter @NoArgsConstructor
public class Hospital {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String name;

    /** e.g. "Super-speciality Hospital", "Multi-speciality Hospital", "Clinic". */
    private String type;

    @Column(length = 500) private String address;
    private String area;
    private String city;
    private String state;
    private String pincode;

    @Column(nullable = false) private double latitude;
    @Column(nullable = false) private double longitude;

    private String phone;

    /** Average patient rating, 0-5. */
    private double rating;
    private int reviewCount;

    private boolean emergency24x7;
    private String openHours;

    /** Comma separated departments, e.g. "Cardiology,Cardiac Surgery,General Medicine". */
    @Column(length = 1000) private String specialties;

    @Column(length = 500) private String about;

    private boolean active = true;
}

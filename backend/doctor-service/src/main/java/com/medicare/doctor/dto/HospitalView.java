package com.medicare.doctor.dto;

import java.math.BigDecimal;
import java.util.List;

/** Hospital as shown in search results: includes distance from the patient and doctor summary. */
public record HospitalView(Long id, String name, String type, String address, String area, String city, String state,
                           String pincode, double latitude, double longitude, String phone, double rating,
                           int reviewCount, boolean emergency24x7, String openHours, List<String> specialties,
                           String about, Double distanceKm, int doctorCount, BigDecimal minFee,
                           boolean onlineAvailable) {}

package com.medicare.appointment.repository;

import com.medicare.appointment.model.Prescription;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface PrescriptionRepository extends JpaRepository<Prescription, Long> {
    Optional<Prescription> findByAppointmentId(Long appointmentId);
    List<Prescription> findByPatientIdOrderByIssuedAtDesc(Long patientId);
    List<Prescription> findByDoctorEmailIgnoreCaseOrderByIssuedAtDesc(String doctorEmail);
    List<Prescription> findAllByOrderByIssuedAtDesc();
}

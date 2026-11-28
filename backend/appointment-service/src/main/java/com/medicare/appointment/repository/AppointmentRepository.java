package com.medicare.appointment.repository;

import com.medicare.appointment.model.Appointment;
import com.medicare.appointment.model.AppointmentStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDateTime;
import java.util.List;

public interface AppointmentRepository extends JpaRepository<Appointment, Long> {
    List<Appointment> findByPatientIdOrderByAppointmentTimeDesc(Long patientId);
    List<Appointment> findByDoctorEmailIgnoreCaseOrderByAppointmentTimeDesc(String doctorEmail);
    List<Appointment> findAllByOrderByAppointmentTimeDesc();
    boolean existsByPatientIdAndAppointmentTimeAndStatus(Long patientId, LocalDateTime time, AppointmentStatus status);
}

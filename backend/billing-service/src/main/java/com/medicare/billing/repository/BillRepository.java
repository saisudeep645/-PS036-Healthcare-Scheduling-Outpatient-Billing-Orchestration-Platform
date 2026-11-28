package com.medicare.billing.repository;

import com.medicare.billing.model.Bill;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface BillRepository extends JpaRepository<Bill, Long> {
    Optional<Bill> findByAppointmentId(Long appointmentId);
    boolean existsByAppointmentId(Long appointmentId);
    List<Bill> findByPatientIdOrderByCreatedAtDesc(Long patientId);
    List<Bill> findAllByOrderByCreatedAtDesc();
}

package com.medicare.doctor.repository;

import com.medicare.doctor.model.Hospital;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface HospitalRepository extends JpaRepository<Hospital, Long> {
    List<Hospital> findByActiveTrue();
    Optional<Hospital> findByNameIgnoreCase(String name);
}

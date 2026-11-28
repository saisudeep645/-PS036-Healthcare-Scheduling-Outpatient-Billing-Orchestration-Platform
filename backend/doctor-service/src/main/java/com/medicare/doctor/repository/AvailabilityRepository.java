package com.medicare.doctor.repository;

import com.medicare.doctor.model.Availability;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

public interface AvailabilityRepository extends JpaRepository<Availability, Long> {
    List<Availability> findByDoctorIdAndDateGreaterThanEqualOrderByDateAscStartTimeAsc(Long doctorId, LocalDate from);
    List<Availability> findByDoctorIdAndBookedFalseAndDateGreaterThanEqualOrderByDateAscStartTimeAsc(Long doctorId, LocalDate from);
    boolean existsByDoctorIdAndDateAndStartTime(Long doctorId, LocalDate date, LocalTime startTime);

    /** Atomic compare-and-set: returns 1 only for the single caller that wins the slot (no double booking). */
    @Modifying(clearAutomatically = true)
    @Query("update Availability a set a.booked = true where a.id = :id and a.booked = false")
    int reserve(@Param("id") Long id);

    @Modifying(clearAutomatically = true)
    @Query("update Availability a set a.booked = false where a.id = :id")
    int release(@Param("id") Long id);
}

package com.medicare.doctor.service;

import com.medicare.doctor.dto.AvailabilityRequest;
import com.medicare.doctor.dto.SlotInfo;
import com.medicare.doctor.model.Availability;
import com.medicare.doctor.model.Doctor;
import com.medicare.doctor.repository.AvailabilityRepository;
import com.medicare.doctor.repository.DoctorRepository;
import com.medicare.doctor.security.AuthUser;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

@Service
@RequiredArgsConstructor
public class AvailabilityService {
    private final AvailabilityRepository repo;
    private final DoctorRepository doctors;
    private final DoctorService doctorService;

    public List<Availability> list(Long doctorId, LocalDate from) {
        doctorService.get(doctorId);
        return repo.findByDoctorIdAndDateGreaterThanEqualOrderByDateAscStartTimeAsc(
                doctorId, from == null ? LocalDate.now() : from);
    }

    /** Earliest still-open slot in the future, or null when the doctor has none. */
    public LocalDateTime nextSlot(Long doctorId) {
        LocalDateTime now = LocalDateTime.now();
        return repo.findByDoctorIdAndBookedFalseAndDateGreaterThanEqualOrderByDateAscStartTimeAsc(doctorId, now.toLocalDate())
                .stream()
                .map(a -> LocalDateTime.of(a.getDate(), a.getStartTime()))
                .filter(t -> t.isAfter(now))
                .findFirst().orElse(null);
    }

    @Transactional
    public List<Availability> add(Long doctorId, AvailabilityRequest r, AuthUser user) {
        Doctor d = doctorService.get(doctorId);
        doctorService.assertCanManage(d, user);
        int minutes = r.slotMinutes() == null ? 30 : r.slotMinutes();
        if (minutes < 5 || minutes > 240) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Slot length must be between 5 and 240 minutes");
        }
        if (!r.endTime().isAfter(r.startTime())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "End time must be after start time");
        }
        if (r.date().isBefore(LocalDate.now())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Date cannot be in the past");
        }
        LocalDate until = r.untilDate() == null ? r.date() : r.untilDate();
        if (until.isBefore(r.date())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "The end date must be on or after the start date");
        }
        if (until.isAfter(r.date().plusDays(90))) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "You can add at most 90 days of slots at a time");
        }
        Set<Integer> weekdays = r.weekdays() == null || r.weekdays().isEmpty() ? null : new HashSet<>(r.weekdays());
        List<Availability> created = new ArrayList<>();
        for (LocalDate day = r.date(); !day.isAfter(until); day = day.plusDays(1)) {
            if (weekdays != null && !weekdays.contains(day.getDayOfWeek().getValue())) continue;
            created.addAll(generate(doctorId, day, r.startTime(), r.endTime(), minutes));
        }
        if (created.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "These slots already exist");
        }
        return created;
    }

    public List<Availability> generate(Long doctorId, LocalDate date, LocalTime start, LocalTime end, int minutes) {
        List<Availability> out = new ArrayList<>();
        LocalTime t = start;
        while (t.plusMinutes(minutes).isAfter(t) && !t.plusMinutes(minutes).isAfter(end)) {
            if (!repo.existsByDoctorIdAndDateAndStartTime(doctorId, date, t)) {
                Availability a = new Availability();
                a.setDoctorId(doctorId);
                a.setDate(date);
                a.setStartTime(t);
                a.setEndTime(t.plusMinutes(minutes));
                out.add(repo.save(a));
            }
            t = t.plusMinutes(minutes);
        }
        return out;
    }

    @Transactional
    public void delete(Long doctorId, Long slotId, AuthUser user) {
        Doctor d = doctorService.get(doctorId);
        doctorService.assertCanManage(d, user);
        Availability a = repo.findById(slotId)
                .filter(s -> s.getDoctorId().equals(doctorId))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Slot not found"));
        if (a.isBooked()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "A booked slot cannot be removed. Cancel the appointment first");
        }
        repo.delete(a);
    }

    /** Called by appointment-service (Appointment -> Doctor). Wins the slot atomically or fails with 409. */
    @Transactional
    public SlotInfo reserve(Long slotId) {
        Availability a = repo.findById(slotId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Slot not found"));
        if (LocalDateTime.of(a.getDate(), a.getStartTime()).isBefore(LocalDateTime.now())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Slot is in the past");
        }
        Doctor d = doctors.findById(a.getDoctorId()).filter(Doctor::isActive)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Doctor not found"));
        if (repo.reserve(slotId) == 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Slot already booked");
        }
        return new SlotInfo(a.getId(), d.getId(), d.getName(), d.getEmail(), d.getSpecialization(), d.getFacility(),
                d.getConsultationFee(), a.getDate(), a.getStartTime(), a.getEndTime(),
                d.getHospitalId(), d.getOnlineFee(), d.getConsultationModes());
    }

    @Transactional
    public void release(Long slotId) {
        repo.release(slotId);
    }
}

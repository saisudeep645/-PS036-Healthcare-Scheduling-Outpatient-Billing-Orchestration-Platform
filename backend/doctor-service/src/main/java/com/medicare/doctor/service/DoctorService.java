package com.medicare.doctor.service;

import com.medicare.doctor.catalog.DiseaseCatalog;
import com.medicare.doctor.dto.DoctorRequest;
import com.medicare.doctor.model.Doctor;
import com.medicare.doctor.model.Hospital;
import com.medicare.doctor.repository.DoctorRepository;
import com.medicare.doctor.repository.HospitalRepository;
import com.medicare.doctor.security.AuthUser;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.Arrays;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class DoctorService {
    private final DoctorRepository repo;
    private final HospitalRepository hospitals;

    private static boolean has(String filter, String value) {
        return filter == null || filter.isBlank()
                || (value != null && value.toLowerCase().contains(filter.trim().toLowerCase()));
    }

    /** ONLINE / OFFLINE support of a doctor. A doctor with no stored value supports both. */
    public static boolean supportsMode(Doctor d, String mode) {
        if (mode == null || mode.isBlank()) return true;
        String modes = d.getConsultationModes();
        if (modes == null || modes.isBlank()) return true;
        return Arrays.stream(modes.split(",")).map(s -> s.trim().toUpperCase(Locale.ROOT))
                .anyMatch(s -> s.equals(mode.trim().toUpperCase(Locale.ROOT)));
    }

    public List<Doctor> search(String name, String specialization, String facility) {
        return search(name, specialization, facility, null, null, null, null);
    }

    public List<Doctor> search(String name, String specialization, String facility, Long hospitalId, String mode,
                               Double minRating, String disease) {
        Set<String> diseaseSpecs = DiseaseCatalog.specializationsFor(disease).stream()
                .map(s -> s.toLowerCase(Locale.ROOT)).collect(Collectors.toSet());
        boolean diseaseGiven = disease != null && !disease.isBlank();
        return repo.findByActiveTrueOrderByNameAsc().stream()
                .filter(d -> has(name, d.getName()) && has(specialization, d.getSpecialization())
                        && has(facility, d.getFacility()))
                .filter(d -> hospitalId == null || hospitalId.equals(d.getHospitalId()))
                .filter(d -> supportsMode(d, mode))
                .filter(d -> minRating == null || (d.getRating() != null && d.getRating() >= minRating))
                .filter(d -> !diseaseGiven
                        || (diseaseSpecs.isEmpty() ? has(disease, d.getSpecialization())
                        : diseaseSpecs.contains(d.getSpecialization().toLowerCase(Locale.ROOT))))
                .toList();
    }

    public Doctor get(Long id) {
        return repo.findById(id).filter(Doctor::isActive)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Doctor not found"));
    }

    public Doctor me(String email) {
        return repo.findByEmailIgnoreCase(email).filter(Doctor::isActive)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "No doctor profile for this login"));
    }

    public Doctor create(DoctorRequest r) {
        if (repo.existsByEmailIgnoreCase(r.email())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "A doctor with this email already exists");
        }
        Doctor d = new Doctor();
        apply(d, r);
        return repo.save(d);
    }

    public Doctor update(Long id, DoctorRequest r, AuthUser user) {
        Doctor d = get(id);
        assertCanManage(d, user);
        apply(d, r);
        if ("DOCTOR".equals(user.role())) {
            d.setEmail(user.email()); // a doctor cannot re-link the profile to someone else
        }
        return repo.save(d);
    }

    public void deactivate(Long id) {
        Doctor d = get(id);
        d.setActive(false);
        repo.save(d);
    }

    /** DOCTOR may only touch their own profile / schedule; admin-type roles may touch any. */
    public void assertCanManage(Doctor d, AuthUser user) {
        if ("DOCTOR".equals(user.role()) && !d.getEmail().equalsIgnoreCase(user.email())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You can only manage your own profile and schedule");
        }
    }

    private void apply(Doctor d, DoctorRequest r) {
        d.setName(r.name().trim());
        d.setEmail(r.email().trim().toLowerCase());
        d.setSpecialization(r.specialization().trim());
        d.setQualification(r.qualification());
        d.setFacility(r.facility());
        d.setPhone(r.phone());
        d.setConsultationFee(r.consultationFee());

        if (r.hospitalId() != null) {
            Hospital h = hospitals.findById(r.hospitalId()).filter(Hospital::isActive)
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Hospital not found"));
            d.setHospitalId(h.getId());
            d.setFacility(h.getName());
        }
        if (r.onlineFee() != null) d.setOnlineFee(r.onlineFee());
        if (r.consultationModes() != null && !r.consultationModes().isBlank()) {
            d.setConsultationModes(normalizeModes(r.consultationModes()));
        } else if (d.getConsultationModes() == null) {
            d.setConsultationModes("ONLINE,OFFLINE");
        }
        if (r.experienceYears() != null) d.setExperienceYears(r.experienceYears());
        if (r.languages() != null) d.setLanguages(r.languages());
        if (r.about() != null) d.setAbout(r.about());
    }

    private static String normalizeModes(String raw) {
        Set<String> out = Arrays.stream(raw.split(","))
                .map(s -> s.trim().toUpperCase(Locale.ROOT))
                .filter(s -> s.equals("ONLINE") || s.equals("OFFLINE"))
                .collect(Collectors.toCollection(LinkedHashSet::new));
        if (out.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Consultation modes must be ONLINE, OFFLINE or both");
        }
        return String.join(",", out);
    }
}

package com.medicare.doctor.service;

import com.medicare.doctor.catalog.DiseaseCatalog;
import com.medicare.doctor.dto.DoctorCard;
import com.medicare.doctor.dto.HospitalRequest;
import com.medicare.doctor.dto.HospitalView;
import com.medicare.doctor.model.Doctor;
import com.medicare.doctor.model.Hospital;
import com.medicare.doctor.repository.DoctorRepository;
import com.medicare.doctor.repository.HospitalRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Comparator;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.TreeSet;
import java.util.stream.Collectors;

/** Hospital discovery: search by rating, nearest location, speciality and disease. */
@Service
@RequiredArgsConstructor
public class HospitalService {
    private static final double EARTH_KM = 6371.0088;

    private final HospitalRepository repo;
    private final DoctorRepository doctors;
    private final DoctorService doctorService;
    private final AvailabilityService availability;

    // ---------------------------------------------------------------- search
    public List<HospitalView> search(String q, String disease, String specialization, Double lat, Double lng,
                                     Double radiusKm, Double minRating, boolean emergency, boolean online,
                                     String sort) {
        Map<Long, List<Doctor>> byHospital = doctors.findByActiveTrueOrderByNameAsc().stream()
                .filter(d -> d.getHospitalId() != null)
                .collect(Collectors.groupingBy(Doctor::getHospitalId));

        // exact speciality names we are looking for (from a disease, or typed/selected speciality)
        Set<String> exact = new LinkedHashSet<>();
        // free text fallback when a "disease" matches nothing in the catalog
        String fuzzy = null;
        if (specialization != null && !specialization.isBlank()) exact.add(lower(specialization));
        if (disease != null && !disease.isBlank()) {
            List<String> specs = DiseaseCatalog.specializationsFor(disease);
            if (specs.isEmpty()) fuzzy = lower(disease);
            else specs.forEach(s -> exact.add(lower(s)));
        }
        final String fuzzyText = fuzzy;
        final String query = q == null ? "" : lower(q);

        List<HospitalView> out = new ArrayList<>();
        for (Hospital h : repo.findByActiveTrue()) {
            List<Doctor> docs = byHospital.getOrDefault(h.getId(), List.of());
            Set<String> offered = offered(h, docs).stream().map(HospitalService::lower).collect(Collectors.toSet());

            if (!exact.isEmpty() && exact.stream().noneMatch(offered::contains)) continue;
            if (fuzzyText != null && offered.stream().noneMatch(o -> o.contains(fuzzyText))) continue;
            if (!query.isEmpty() && !matchesText(h, offered, query)) continue;
            if (minRating != null && h.getRating() < minRating) continue;
            if (emergency && !h.isEmergency24x7()) continue;
            if (online && docs.stream().noneMatch(d -> DoctorService.supportsMode(d, "ONLINE"))) continue;

            Double dist = distance(lat, lng, h);
            if (radiusKm != null && dist != null && dist > radiusKm) continue;
            out.add(view(h, docs, dist));
        }
        out.sort(comparator(sort, lat != null && lng != null));
        return out;
    }

    public HospitalView get(Long id, Double lat, Double lng) {
        Hospital h = find(id);
        List<Doctor> docs = doctors.findByActiveTrueOrderByNameAsc().stream()
                .filter(d -> id.equals(d.getHospitalId())).toList();
        return view(h, docs, distance(lat, lng, h));
    }

    public List<DoctorCard> doctorsOf(Long hospitalId, String specialization, String disease, String mode) {
        find(hospitalId);
        return doctorService.search(null, specialization, null, hospitalId, mode, null, disease).stream()
                .map(this::card).toList();
    }

    public List<String> specializations() {
        return doctors.findByActiveTrueOrderByNameAsc().stream().map(Doctor::getSpecialization)
                .collect(Collectors.toCollection(TreeSet::new)).stream().toList();
    }

    // ---------------------------------------------------------------- admin
    public Hospital create(HospitalRequest r) {
        Hospital h = new Hospital();
        apply(h, r);
        return repo.save(h);
    }

    public Hospital update(Long id, HospitalRequest r) {
        Hospital h = find(id);
        apply(h, r);
        return repo.save(h);
    }

    public void deactivate(Long id) {
        Hospital h = find(id);
        h.setActive(false);
        repo.save(h);
    }

    // ---------------------------------------------------------------- helpers
    private Hospital find(Long id) {
        return repo.findById(id).filter(Hospital::isActive)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Hospital not found"));
    }

    private void apply(Hospital h, HospitalRequest r) {
        if (r.latitude() < -90 || r.latitude() > 90 || r.longitude() < -180 || r.longitude() > 180) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Latitude/longitude out of range");
        }
        h.setName(r.name().trim());
        h.setType(r.type());
        h.setAddress(r.address());
        h.setArea(r.area());
        h.setCity(r.city().trim());
        h.setState(r.state());
        h.setPincode(r.pincode());
        h.setLatitude(r.latitude());
        h.setLongitude(r.longitude());
        h.setPhone(r.phone());
        if (r.rating() != null) h.setRating(Math.max(0, Math.min(5, r.rating())));
        h.setEmergency24x7(Boolean.TRUE.equals(r.emergency24x7()));
        h.setOpenHours(r.openHours());
        h.setSpecialties(r.specialties());
        h.setAbout(r.about());
    }

    private DoctorCard card(Doctor d) {
        return new DoctorCard(d.getId(), d.getName(), d.getSpecialization(), d.getQualification(), d.getFacility(),
                d.getHospitalId(), d.getConsultationFee(), d.getOnlineFee(), d.getConsultationModes(),
                d.getExperienceYears(), d.getRating(), d.getReviewCount(), d.getLanguages(), d.getAbout(),
                availability.nextSlot(d.getId()));
    }

    private static List<String> offered(Hospital h, List<Doctor> docs) {
        Set<String> s = new LinkedHashSet<>();
        if (h.getSpecialties() != null) {
            Arrays.stream(h.getSpecialties().split(",")).map(String::trim).filter(x -> !x.isEmpty()).forEach(s::add);
        }
        docs.forEach(d -> s.add(d.getSpecialization()));
        return new ArrayList<>(s);
    }

    private static boolean matchesText(Hospital h, Set<String> offered, String q) {
        return lower(h.getName()).contains(q) || lower(h.getArea()).contains(q) || lower(h.getCity()).contains(q)
                || lower(h.getAddress()).contains(q) || lower(h.getPincode()).contains(q)
                || offered.stream().anyMatch(o -> o.contains(q));
    }

    private HospitalView view(Hospital h, List<Doctor> docs, Double dist) {
        BigDecimal minFee = docs.stream().map(Doctor::getConsultationFee).filter(f -> f != null)
                .min(Comparator.naturalOrder()).orElse(null);
        boolean online = docs.stream().anyMatch(d -> DoctorService.supportsMode(d, "ONLINE"));
        return new HospitalView(h.getId(), h.getName(), h.getType(), h.getAddress(), h.getArea(), h.getCity(),
                h.getState(), h.getPincode(), h.getLatitude(), h.getLongitude(), h.getPhone(), h.getRating(),
                h.getReviewCount(), h.isEmergency24x7(), h.getOpenHours(), offered(h, docs), h.getAbout(),
                dist == null ? null : Math.round(dist * 10.0) / 10.0, docs.size(), minFee, online);
    }

    private static Comparator<HospitalView> comparator(String sort, boolean hasLocation) {
        String s = sort == null || sort.isBlank() ? (hasLocation ? "nearest" : "rating") : lower(sort);
        Comparator<HospitalView> byRating = Comparator.comparingDouble(HospitalView::rating).reversed()
                .thenComparing(Comparator.comparingInt(HospitalView::reviewCount).reversed());
        return switch (s) {
            case "nearest" -> Comparator.comparing(HospitalView::distanceKm, Comparator.nullsLast(Comparator.naturalOrder()))
                    .thenComparing(byRating);
            case "fee" -> Comparator.comparing(HospitalView::minFee, Comparator.nullsLast(Comparator.naturalOrder()))
                    .thenComparing(byRating);
            default -> byRating;
        };
    }

    /** Great-circle distance (haversine) in km; null when the patient's location is unknown. */
    static Double distance(Double lat, Double lng, Hospital h) {
        if (lat == null || lng == null) return null;
        double dLat = Math.toRadians(h.getLatitude() - lat);
        double dLng = Math.toRadians(h.getLongitude() - lng);
        double a = Math.sin(dLat / 2) * Math.sin(dLat / 2)
                + Math.cos(Math.toRadians(lat)) * Math.cos(Math.toRadians(h.getLatitude()))
                * Math.sin(dLng / 2) * Math.sin(dLng / 2);
        return EARTH_KM * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    }

    private static String lower(String s) {
        return s == null ? "" : s.trim().toLowerCase(Locale.ROOT);
    }
}

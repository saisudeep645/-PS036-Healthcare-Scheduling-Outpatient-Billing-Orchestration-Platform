package com.medicare.doctor.controller;

import io.swagger.v3.oas.annotations.tags.Tag;
import io.swagger.v3.oas.annotations.security.SecurityRequirements;

import com.medicare.doctor.catalog.DiseaseCatalog;
import com.medicare.doctor.dto.DoctorCard;
import com.medicare.doctor.dto.HospitalRequest;
import com.medicare.doctor.dto.HospitalView;
import com.medicare.doctor.model.Hospital;
import com.medicare.doctor.service.HospitalService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * Hospital discovery. All GET endpoints are public (patients can browse before they sign in);
 * changes are limited to facility / system administrators.
 */
@Tag(name = "3. Hospitals", description = "Public discovery (GET) + admin management")
@RestController
@RequestMapping("/api/hospitals")
@RequiredArgsConstructor
public class HospitalController {
    private final HospitalService service;

    /** sort = nearest | rating | fee. Without lat/lng the default is rating. */
    @GetMapping
    @SecurityRequirements
    public List<HospitalView> search(@RequestParam(required = false) String q,
                                     @RequestParam(required = false) String disease,
                                     @RequestParam(required = false) String specialization,
                                     @RequestParam(required = false) Double lat,
                                     @RequestParam(required = false) Double lng,
                                     @RequestParam(required = false) Double radiusKm,
                                     @RequestParam(required = false) Double minRating,
                                     @RequestParam(defaultValue = "false") boolean emergency,
                                     @RequestParam(defaultValue = "false") boolean online,
                                     @RequestParam(required = false) String sort) {
        return service.search(q, disease, specialization, lat, lng, radiusKm, minRating, emergency, online, sort);
    }

    @GetMapping("/diseases")
    @SecurityRequirements
    public List<DiseaseCatalog.Condition> diseases() {
        return DiseaseCatalog.ALL;
    }

    @GetMapping("/specializations")
    @SecurityRequirements
    public List<String> specializations() {
        return service.specializations();
    }

    @GetMapping("/{id}")
    @SecurityRequirements
    public HospitalView get(@PathVariable Long id,
                            @RequestParam(required = false) Double lat,
                            @RequestParam(required = false) Double lng) {
        return service.get(id, lat, lng);
    }

    @GetMapping("/{id}/doctors")
    @SecurityRequirements
    public List<DoctorCard> doctors(@PathVariable Long id,
                                    @RequestParam(required = false) String specialization,
                                    @RequestParam(required = false) String disease,
                                    @RequestParam(required = false) String mode) {
        return service.doctorsOf(id, specialization, disease, mode);
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('FACILITY_ADMIN','ADMIN','SUPER_ADMIN')")
    public ResponseEntity<Hospital> create(@Valid @RequestBody HospitalRequest r) {
        return ResponseEntity.status(201).body(service.create(r));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('FACILITY_ADMIN','ADMIN','SUPER_ADMIN')")
    public Hospital update(@PathVariable Long id, @Valid @RequestBody HospitalRequest r) {
        return service.update(id, r);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('FACILITY_ADMIN','ADMIN','SUPER_ADMIN')")
    public ResponseEntity<Void> deactivate(@PathVariable Long id) {
        service.deactivate(id);
        return ResponseEntity.noContent().build();
    }
}

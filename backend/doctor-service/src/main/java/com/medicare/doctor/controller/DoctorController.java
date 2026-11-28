package com.medicare.doctor.controller;

import io.swagger.v3.oas.annotations.tags.Tag;

import com.medicare.doctor.dto.DoctorRequest;
import com.medicare.doctor.model.Doctor;
import com.medicare.doctor.security.AuthUser;
import com.medicare.doctor.service.DoctorService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@Tag(name = "4. Doctors", description = "Doctor profiles")
@RestController
@RequestMapping("/api/doctors")
@RequiredArgsConstructor
public class DoctorController {
    private final DoctorService service;

    @GetMapping
    public List<Doctor> search(@RequestParam(required = false) String name,
                               @RequestParam(required = false) String specialization,
                               @RequestParam(required = false) String facility,
                               @RequestParam(required = false) Long hospitalId,
                               @RequestParam(required = false) String mode,
                               @RequestParam(required = false) Double minRating,
                               @RequestParam(required = false) String disease) {
        return service.search(name, specialization, facility, hospitalId, mode, minRating, disease);
    }

    @GetMapping("/me")
    @PreAuthorize("hasRole('DOCTOR')")
    public Doctor me(@AuthenticationPrincipal AuthUser user) {
        return service.me(user.email());
    }

    @GetMapping("/{id}")
    public Doctor get(@PathVariable Long id) {
        return service.get(id);
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('FACILITY_ADMIN','ADMIN','SUPER_ADMIN')")
    public ResponseEntity<Doctor> create(@Valid @RequestBody DoctorRequest r) {
        return ResponseEntity.status(201).body(service.create(r));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('DOCTOR','FACILITY_ADMIN','ADMIN','SUPER_ADMIN')")
    public Doctor update(@PathVariable Long id, @Valid @RequestBody DoctorRequest r,
                         @AuthenticationPrincipal AuthUser user) {
        return service.update(id, r, user);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('FACILITY_ADMIN','ADMIN','SUPER_ADMIN')")
    public ResponseEntity<Void> deactivate(@PathVariable Long id) {
        service.deactivate(id);
        return ResponseEntity.noContent().build();
    }
}

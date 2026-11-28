package com.medicare.doctor.controller;

import io.swagger.v3.oas.annotations.tags.Tag;

import com.medicare.doctor.dto.AvailabilityRequest;
import com.medicare.doctor.dto.SlotInfo;
import com.medicare.doctor.model.Availability;
import com.medicare.doctor.security.AuthUser;
import com.medicare.doctor.service.AvailabilityService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@Tag(name = "5. Availability / Slots", description = "Doctor time slots")
@RestController
@RequestMapping("/api/doctors")
@RequiredArgsConstructor
public class AvailabilityController {
    private static final String BOOKERS = "hasAnyRole('PATIENT','RECEPTIONIST','FACILITY_ADMIN','ADMIN','SUPER_ADMIN')";
    private final AvailabilityService service;

    @GetMapping("/{id}/availability")
    public List<Availability> list(@PathVariable Long id,
                                   @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from) {
        return service.list(id, from);
    }

    @PostMapping("/{id}/availability")
    @PreAuthorize("hasAnyRole('DOCTOR','FACILITY_ADMIN','ADMIN','SUPER_ADMIN')")
    public ResponseEntity<List<Availability>> add(@PathVariable Long id, @Valid @RequestBody AvailabilityRequest r,
                                                  @AuthenticationPrincipal AuthUser user) {
        return ResponseEntity.status(201).body(service.add(id, r, user));
    }

    @DeleteMapping("/{id}/availability/{slotId}")
    @PreAuthorize("hasAnyRole('DOCTOR','FACILITY_ADMIN','ADMIN','SUPER_ADMIN')")
    public ResponseEntity<Void> delete(@PathVariable Long id, @PathVariable Long slotId,
                                       @AuthenticationPrincipal AuthUser user) {
        service.delete(id, slotId, user);
        return ResponseEntity.noContent().build();
    }

    /** Used by appointment-service through OpenFeign. */
    @PostMapping("/slots/{slotId}/reserve")
    @PreAuthorize(BOOKERS)
    public SlotInfo reserve(@PathVariable Long slotId) {
        return service.reserve(slotId);
    }

    @PostMapping("/slots/{slotId}/release")
    @PreAuthorize(BOOKERS)
    public ResponseEntity<Void> release(@PathVariable Long slotId) {
        service.release(slotId);
        return ResponseEntity.ok().build();
    }
}

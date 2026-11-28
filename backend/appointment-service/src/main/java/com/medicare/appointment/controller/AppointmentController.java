package com.medicare.appointment.controller;

import io.swagger.v3.oas.annotations.tags.Tag;

import com.medicare.appointment.dto.BookingRequest;
import com.medicare.appointment.dto.CompleteRequest;
import com.medicare.appointment.dto.RescheduleRequest;
import com.medicare.appointment.model.Appointment;
import com.medicare.appointment.security.AuthUser;
import com.medicare.appointment.service.AppointmentService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@Tag(name = "6. Appointments", description = "Book, list, cancel, reschedule, complete")
@RestController
@RequestMapping("/api/appointments")
@RequiredArgsConstructor
public class AppointmentController {
    private final AppointmentService service;

    @PostMapping
    @PreAuthorize("hasAnyRole('PATIENT','RECEPTIONIST','FACILITY_ADMIN','ADMIN','SUPER_ADMIN')")
    public ResponseEntity<Appointment> book(@Valid @RequestBody BookingRequest r, @AuthenticationPrincipal AuthUser user) {
        return ResponseEntity.status(201).body(service.book(r, user));
    }

    /** Patients see their own, doctors see theirs, staff roles see everything. */
    @GetMapping
    public List<Appointment> list(@AuthenticationPrincipal AuthUser user) {
        return service.list(user);
    }

    @PatchMapping("/{id}/cancel")
    @PreAuthorize("hasAnyRole('PATIENT','DOCTOR','RECEPTIONIST','FACILITY_ADMIN','ADMIN','SUPER_ADMIN')")
    public Appointment cancel(@PathVariable Long id, @AuthenticationPrincipal AuthUser user) {
        return service.cancel(id, user);
    }

    @PatchMapping("/{id}/reschedule")
    @PreAuthorize("hasAnyRole('PATIENT','RECEPTIONIST','FACILITY_ADMIN','ADMIN','SUPER_ADMIN')")
    public Appointment reschedule(@PathVariable Long id, @Valid @RequestBody RescheduleRequest r,
                                  @AuthenticationPrincipal AuthUser user) {
        return service.reschedule(id, r.newSlotId(), user);
    }

    @PatchMapping("/{id}/complete")
    @PreAuthorize("hasAnyRole('DOCTOR','ADMIN','SUPER_ADMIN')")
    public Appointment complete(@PathVariable Long id,
                                @Valid @RequestBody(required = false) CompleteRequest body,
                                @AuthenticationPrincipal AuthUser user) {
        return service.complete(id, body, user);
    }
}

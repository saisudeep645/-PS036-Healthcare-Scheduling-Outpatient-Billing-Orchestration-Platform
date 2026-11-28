package com.medicare.appointment.controller;

import io.swagger.v3.oas.annotations.tags.Tag;

import com.medicare.appointment.dto.CompleteRequest;
import com.medicare.appointment.dto.SendResult;
import com.medicare.appointment.model.Prescription;
import com.medicare.appointment.security.AuthUser;
import com.medicare.appointment.service.PrescriptionService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/** Medical receipts: patients read their own, doctors the ones they issued, front-office/admin roles all. */
@Tag(name = "7. Prescriptions", description = "Medical receipts")
@RestController
@RequestMapping("/api/appointments")
@RequiredArgsConstructor
public class PrescriptionController {
    private final PrescriptionService service;

    @GetMapping("/prescriptions")
    public List<Prescription> list(@AuthenticationPrincipal AuthUser user) {
        return service.list(user);
    }

    @GetMapping("/{id}/prescription")
    public Prescription get(@PathVariable Long id, @AuthenticationPrincipal AuthUser user) {
        return service.getFor(id, user);
    }

    @PutMapping("/{id}/prescription")
    @PreAuthorize("hasAnyRole('DOCTOR','ADMIN','SUPER_ADMIN')")
    public Prescription upsert(@PathVariable Long id, @Valid @RequestBody CompleteRequest body,
                               @AuthenticationPrincipal AuthUser user) {
        return service.upsert(id, body, user);
    }

    /** E-mails another copy of the prescription to the patient. */
    @PostMapping("/{id}/prescription/send")
    public SendResult send(@PathVariable Long id, @AuthenticationPrincipal AuthUser user) {
        return service.resend(id, user);
    }
}

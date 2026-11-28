package com.medicare.billing.controller;

import io.swagger.v3.oas.annotations.tags.Tag;

import com.medicare.billing.dto.AdjustRequest;
import com.medicare.billing.dto.BillRequest;
import com.medicare.billing.dto.PaymentRequest;
import com.medicare.billing.model.Bill;
import com.medicare.billing.security.AuthUser;
import com.medicare.billing.service.BillingService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@Tag(name = "9. Billing", description = "Invoices, payments, reports")
@RestController
@RequestMapping("/api/billing")
@RequiredArgsConstructor
public class BillingController {
    private static final String READERS =
            "hasAnyRole('PATIENT','RECEPTIONIST','FACILITY_ADMIN','BILLING','FINANCE_MANAGER','ADMIN','SUPER_ADMIN')";
    private final BillingService service;

    /** Internal endpoint: Appointment -> Billing when a consultation is completed. */
    @PostMapping("/internal/bills")
    @PreAuthorize("hasRole('INTERNAL')")
    public Bill createInternal(@Valid @RequestBody BillRequest r) {
        return service.createIfAbsent(r);
    }

    @PostMapping("/bills")
    @PreAuthorize("hasAnyRole('BILLING','ADMIN','SUPER_ADMIN')")
    public ResponseEntity<Bill> create(@Valid @RequestBody BillRequest r) {
        return ResponseEntity.status(201).body(service.create(r));
    }

    @GetMapping("/bills")
    @PreAuthorize(READERS)
    public List<Bill> list(@AuthenticationPrincipal AuthUser user) {
        return service.list(user);
    }

    @GetMapping("/bills/{id}")
    @PreAuthorize(READERS)
    public Bill get(@PathVariable Long id, @AuthenticationPrincipal AuthUser user) {
        return service.get(id, user);
    }

    @PatchMapping("/bills/{id}/adjust")
    @PreAuthorize("hasAnyRole('BILLING','FINANCE_MANAGER','ADMIN','SUPER_ADMIN')")
    public Bill adjust(@PathVariable Long id, @RequestBody AdjustRequest r) {
        return service.adjust(id, r);
    }

    @PatchMapping("/bills/{id}/payment")
    @PreAuthorize("hasAnyRole('PATIENT','BILLING','FINANCE_MANAGER','ADMIN','SUPER_ADMIN')")
    public Bill payment(@PathVariable Long id, @Valid @RequestBody PaymentRequest r,
                        @AuthenticationPrincipal AuthUser user) {
        return service.updatePayment(id, r, user);
    }

    @GetMapping("/reports/summary")
    @PreAuthorize("hasAnyRole('FINANCE_MANAGER','BILLING','ADMIN','SUPER_ADMIN')")
    public Map<String, Object> summary() {
        return service.summary();
    }
}

package com.medicare.appointment.client;

import com.medicare.appointment.dto.BillCreateRequest;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;

/** Appointment -> Billing. Uses a service-to-service key because the caller (a doctor) may not create bills. */
@FeignClient(name = "billing-service")
public interface BillingClient {
    @PostMapping("/api/billing/internal/bills")
    void createBill(@RequestHeader("X-Internal-Key") String internalKey, @RequestBody BillCreateRequest request);
}

package com.medicare.appointment.client;

import com.medicare.appointment.dto.SlotInfo;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;

/** Appointment -> Doctor. "doctor-service" is resolved through Eureka and load-balanced. */
@FeignClient(name = "doctor-service")
public interface DoctorClient {
    @PostMapping("/api/doctors/slots/{slotId}/reserve")
    SlotInfo reserve(@PathVariable("slotId") Long slotId);

    @PostMapping("/api/doctors/slots/{slotId}/release")
    void release(@PathVariable("slotId") Long slotId);
}

package com.medicare.billing;

import com.medicare.billing.dto.BillRequest;
import com.medicare.billing.model.Bill;
import com.medicare.billing.repository.BillRepository;
import com.medicare.billing.service.BillingService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class BillingServiceTest {
    @Mock BillRepository repo;
    @InjectMocks BillingService service;

    private BillRequest request() {
        BillRequest r = new BillRequest();
        r.setAppointmentId(1L);
        r.setPatientId(7L);
        r.setConsultationFee(new BigDecimal("1000"));
        r.setAdditionalCharges(new BigDecimal("200"));
        r.setDiscount(new BigDecimal("100"));
        return r;
    }

    @Test
    void invoiceTotalIncludesChargesDiscountAndFivePercentTax() {
        when(repo.existsByAppointmentId(1L)).thenReturn(false);
        when(repo.save(any(Bill.class))).thenAnswer(i -> i.getArgument(0));
        Bill b = service.create(request());
        assertEquals(new BigDecimal("55.00"), b.getTax());
        assertEquals(new BigDecimal("1155.00"), b.getAmount());
    }

    @Test
    void secondInvoiceForSameAppointmentIsRejected() {
        when(repo.existsByAppointmentId(1L)).thenReturn(true);
        assertThrows(ResponseStatusException.class, () -> service.create(request()));
    }
}

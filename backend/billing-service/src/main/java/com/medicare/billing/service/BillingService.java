package com.medicare.billing.service;

import com.medicare.billing.dto.AdjustRequest;
import com.medicare.billing.dto.BillRequest;
import com.medicare.billing.dto.PaymentRequest;
import com.medicare.billing.model.Bill;
import com.medicare.billing.model.PaymentStatus;
import com.medicare.billing.repository.BillRepository;
import com.medicare.billing.security.AuthUser;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;

@Service
@RequiredArgsConstructor
public class BillingService {
    static final BigDecimal TAX_RATE = new BigDecimal("0.05"); // 5% GST on consultation services
    private final BillRepository repo;

    private static BigDecimal nz(BigDecimal v) { return v == null ? BigDecimal.ZERO : v; }

    /** Manual invoice generation by billing staff; one invoice per appointment. */
    public Bill create(BillRequest r) {
        if (repo.existsByAppointmentId(r.getAppointmentId())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "An invoice already exists for this appointment");
        }
        return build(r);
    }

    /** Called by appointment-service when a consultation is completed (idempotent). */
    public Bill createIfAbsent(BillRequest r) {
        return repo.findByAppointmentId(r.getAppointmentId()).orElseGet(() -> build(r));
    }

    private Bill build(BillRequest r) {
        Bill b = new Bill();
        b.setAppointmentId(r.getAppointmentId());
        b.setPatientId(r.getPatientId());
        b.setPatientName(r.getPatientName());
        b.setPatientEmail(r.getPatientEmail());
        b.setDoctorName(r.getDoctorName());
        b.setConsultationFee(r.getConsultationFee());
        b.setAdditionalCharges(nz(r.getAdditionalCharges()));
        b.setDiscount(nz(r.getDiscount()));
        recalc(b);
        return repo.save(b);
    }

    void recalc(Bill b) {
        BigDecimal sub = nz(b.getConsultationFee()).add(nz(b.getAdditionalCharges())).subtract(nz(b.getDiscount()));
        if (sub.signum() < 0) sub = BigDecimal.ZERO;
        BigDecimal tax = sub.multiply(TAX_RATE).setScale(2, RoundingMode.HALF_UP);
        b.setTax(tax);
        b.setAmount(sub.add(tax).setScale(2, RoundingMode.HALF_UP));
    }

    public List<Bill> list(AuthUser user) {
        return "PATIENT".equals(user.role())
                ? repo.findByPatientIdOrderByCreatedAtDesc(user.id())
                : repo.findAllByOrderByCreatedAtDesc();
    }

    public Bill get(Long id, AuthUser user) {
        Bill b = repo.findById(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Invoice not found"));
        if ("PATIENT".equals(user.role()) && !Objects.equals(b.getPatientId(), user.id())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You can only view your own invoices");
        }
        return b;
    }

    public Bill adjust(Long id, AdjustRequest r) {
        Bill b = repo.findById(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Invoice not found"));
        if (b.getPaymentStatus() != PaymentStatus.PENDING) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Only pending invoices can be adjusted");
        }
        if (nz(r.additionalCharges()).signum() < 0 || nz(r.discount()).signum() < 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Amounts cannot be negative");
        }
        b.setAdditionalCharges(nz(r.additionalCharges()));
        b.setDiscount(nz(r.discount()));
        recalc(b);
        return repo.save(b);
    }

    public Bill updatePayment(Long id, PaymentRequest r, AuthUser user) {
        Bill b = get(id, user);
        boolean patient = "PATIENT".equals(user.role());
        if (patient && r.paymentStatus() != PaymentStatus.PAID) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Patients can only pay their own invoices");
        }
        if (b.getPaymentStatus() != PaymentStatus.PENDING) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Invoice is already " + b.getPaymentStatus().name().toLowerCase());
        }
        if (r.paymentStatus() == PaymentStatus.PENDING) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Choose PAID or CANCELLED");
        }
        b.setPaymentStatus(r.paymentStatus());
        if (r.paymentStatus() == PaymentStatus.PAID) {
            b.setPaymentMethod(r.paymentMethod() == null || r.paymentMethod().isBlank() ? "Cash" : r.paymentMethod());
            b.setPaidAt(LocalDateTime.now());
        }
        return repo.save(b);
    }

    public Map<String, Object> summary() {
        List<Bill> all = repo.findAll();
        BigDecimal revenue = BigDecimal.ZERO, pending = BigDecimal.ZERO;
        Map<String, BigDecimal> byMonth = new TreeMap<>();
        Map<String, BigDecimal> byDoctor = new TreeMap<>();
        long paid = 0, pend = 0, cancelled = 0;
        DateTimeFormatter month = DateTimeFormatter.ofPattern("yyyy-MM");
        for (Bill b : all) {
            switch (b.getPaymentStatus()) {
                case PAID -> {
                    paid++;
                    revenue = revenue.add(b.getAmount());
                    LocalDateTime when = b.getPaidAt() != null ? b.getPaidAt() : b.getCreatedAt();
                    byMonth.merge(when.format(month), b.getAmount(), BigDecimal::add);
                    byDoctor.merge(String.valueOf(b.getDoctorName()), b.getAmount(), BigDecimal::add);
                }
                case PENDING -> { pend++; pending = pending.add(b.getAmount()); }
                case CANCELLED -> cancelled++;
            }
        }
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("totalBills", all.size());
        m.put("paidCount", paid);
        m.put("pendingCount", pend);
        m.put("cancelledCount", cancelled);
        m.put("totalRevenue", revenue);
        m.put("outstandingAmount", pending);
        m.put("revenueByMonth", byMonth);
        m.put("revenueByDoctor", byDoctor);
        return m;
    }
}

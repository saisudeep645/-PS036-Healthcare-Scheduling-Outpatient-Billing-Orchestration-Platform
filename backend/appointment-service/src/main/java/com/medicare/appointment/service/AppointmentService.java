package com.medicare.appointment.service;

import com.medicare.appointment.client.BillingClient;
import com.medicare.appointment.client.DoctorClient;
import com.medicare.appointment.dto.BillCreateRequest;
import com.medicare.appointment.dto.BookingRequest;
import com.medicare.appointment.dto.CompleteRequest;
import com.medicare.appointment.dto.SlotInfo;
import com.medicare.appointment.model.Appointment;
import com.medicare.appointment.model.AppointmentStatus;
import com.medicare.appointment.repository.AppointmentRepository;
import com.medicare.appointment.security.AuthUser;
import feign.FeignException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Locale;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Slf4j
public class AppointmentService {
    private final AppointmentRepository repo;
    private final DoctorClient doctorClient;
    private final BillingClient billingClient;
    private final NotificationService notifier;
    private final PrescriptionService prescriptions;

    @Value("${internal.key:}")
    private String internalKey;

    /** Video provider for ONLINE consultations. Any service that accepts a room name in the URL works (default: Jitsi Meet). */
    @Value("${medicare.video.base-url:https://meet.jit.si}")
    private String videoBaseUrl;

    // ---------- queries
    public List<Appointment> list(AuthUser user) {
        return switch (user.role()) {
            case "PATIENT" -> repo.findByPatientIdOrderByAppointmentTimeDesc(user.id());
            case "DOCTOR" -> repo.findByDoctorEmailIgnoreCaseOrderByAppointmentTimeDesc(user.email());
            default -> repo.findAllByOrderByAppointmentTimeDesc();
        };
    }

    // ---------- booking
    @Transactional
    public Appointment book(BookingRequest req, AuthUser user) {
        Long pid; String pname; String pmail;
        if ("PATIENT".equals(user.role())) {
            pid = user.id(); pname = user.name(); pmail = user.email();
        } else {
            if (req.patientId() == null || req.patientName() == null || req.patientName().isBlank()) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Choose the patient to book for");
            }
            pid = req.patientId(); pname = req.patientName(); pmail = req.patientEmail();
        }
        String mode = normalizeMode(req.consultationMode());
        SlotInfo slot = reserve(req.slotId());          // Appointment -> Doctor (atomic, prevents double booking)
        LocalDateTime time = LocalDateTime.of(slot.date(), slot.startTime());
        if (repo.existsByPatientIdAndAppointmentTimeAndStatus(pid, time, AppointmentStatus.BOOKED)) {
            release(slot.slotId());
            throw new ResponseStatusException(HttpStatus.CONFLICT, "The patient already has an appointment at this time");
        }
        try {
            if (!doctorOffers(slot.consultationModes(), mode)) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "This doctor does not offer "
                        + ("ONLINE".equals(mode) ? "video consultations" : "in-person visits"));
            }
            Appointment a = new Appointment();
            a.setPatientId(pid); a.setPatientName(pname); a.setPatientEmail(pmail);
            a.setConsultationMode(mode);
            fill(a, slot);
            if ("ONLINE".equals(mode)) a.setMeetingLink(newMeetingLink());
            a.setNotes(req.notes());
            a.setConcern(req.concern() == null || req.concern().isBlank() ? null : req.concern().trim());
            a.setBookedBy(user.email());
            Appointment saved = repo.save(a);
            notifier.bookingConfirmed(saved);
            return saved;
        } catch (RuntimeException e) {
            release(slot.slotId());
            throw e;
        }
    }

    @Transactional
    public Appointment cancel(Long id, AuthUser user) {
        Appointment a = load(id, user);
        requireBooked(a);
        a.setStatus(AppointmentStatus.CANCELLED);
        release(a.getSlotId());
        Appointment saved = repo.save(a);
        notifier.cancelled(saved);
        return saved;
    }

    @Transactional
    public Appointment reschedule(Long id, Long newSlotId, AuthUser user) {
        Appointment a = load(id, user);
        requireBooked(a);
        if (newSlotId.equals(a.getSlotId())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Pick a different slot");
        }
        SlotInfo slot = reserve(newSlotId);
        Long oldSlot = a.getSlotId();
        fill(a, slot);
        Appointment saved = repo.save(a);
        release(oldSlot);
        notifier.rescheduled(saved);
        return saved;
    }

    /**
     * Doctor completes the consultation (online or in person). If a prescription is supplied it is stored and delivered
     * to the patient (in-app + e-mail), and Appointment calls Billing to raise the invoice.
     */
    @Transactional
    public Appointment complete(Long id, CompleteRequest body, AuthUser user) {
        Appointment a = repo.findById(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Appointment not found"));
        if ("DOCTOR".equals(user.role()) && !a.getDoctorEmail().equalsIgnoreCase(user.email())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "This is not your appointment");
        }
        requireBooked(a);
        a.setStatus(AppointmentStatus.COMPLETED);
        Appointment saved = repo.save(a);
        if (body != null && body.hasContent()) {
            prescriptions.issue(saved, body);
        } else {
            notifier.consultationCompleted(saved);
        }
        try {
            billingClient.createBill(internalKey, new BillCreateRequest(saved.getId(), saved.getPatientId(),
                    saved.getPatientName(), saved.getPatientEmail(), saved.getDoctorName(), saved.getFee(),
                    BigDecimal.ZERO, BigDecimal.ZERO));
        } catch (Exception e) {
            // Consultation stays completed; billing staff can still generate the invoice manually.
            log.warn("Invoice auto-generation failed for appointment {}: {}", id, e.getMessage());
        }
        return saved;
    }

    // ---------- helpers
    private void fill(Appointment a, SlotInfo s) {
        a.setDoctorId(s.doctorId()); a.setDoctorName(s.doctorName()); a.setDoctorEmail(s.doctorEmail());
        a.setSpecialization(s.specialization()); a.setFacility(s.facility()); a.setHospitalId(s.hospitalId());
        a.setSlotId(s.slotId());
        a.setAppointmentTime(LocalDateTime.of(s.date(), s.startTime()));
        a.setFee("ONLINE".equals(a.getConsultationMode()) && s.onlineFee() != null ? s.onlineFee() : s.consultationFee());
    }

    private static String normalizeMode(String raw) {
        if (raw == null || raw.isBlank()) return "OFFLINE";
        String m = raw.trim().toUpperCase(Locale.ROOT);
        if (!m.equals("ONLINE") && !m.equals("OFFLINE")) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Consultation mode must be ONLINE or OFFLINE");
        }
        return m;
    }

    /** A doctor with no stored modes supports both. */
    private static boolean doctorOffers(String modes, String mode) {
        if (modes == null || modes.isBlank()) return true;
        for (String m : modes.split(",")) {
            if (m.trim().equalsIgnoreCase(mode)) return true;
        }
        return false;
    }

    private String newMeetingLink() {
        String base = videoBaseUrl == null || videoBaseUrl.isBlank() ? "https://meet.jit.si" : videoBaseUrl.trim();
        if (base.endsWith("/")) base = base.substring(0, base.length() - 1);
        return base + "/MediCare-" + UUID.randomUUID().toString().replace("-", "").substring(0, 14);
    }

    private Appointment load(Long id, AuthUser user) {
        Appointment a = repo.findById(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Appointment not found"));
        boolean ok = switch (user.role()) {
            case "PATIENT" -> a.getPatientId().equals(user.id());
            case "DOCTOR" -> a.getDoctorEmail().equalsIgnoreCase(user.email());
            case "RECEPTIONIST", "FACILITY_ADMIN", "ADMIN", "SUPER_ADMIN" -> true;
            default -> false;
        };
        if (!ok) throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You cannot modify this appointment");
        return a;
    }

    private void requireBooked(Appointment a) {
        if (a.getStatus() != AppointmentStatus.BOOKED) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Appointment is already " + a.getStatus().name().toLowerCase());
        }
    }

    private SlotInfo reserve(Long slotId) {
        try {
            return doctorClient.reserve(slotId);
        } catch (FeignException e) {
            throw switch (e.status()) {
                case 409 -> new ResponseStatusException(HttpStatus.CONFLICT, "This slot has just been booked. Please pick another");
                case 404 -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Slot or doctor not found");
                case 400 -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "This slot is no longer available");
                case 401, 403 -> new ResponseStatusException(HttpStatus.FORBIDDEN, "Not allowed to book this slot");
                default -> new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Doctor service is unavailable. Please retry");
            };
        }
    }

    private void release(Long slotId) {
        try {
            doctorClient.release(slotId);
        } catch (Exception e) {
            log.warn("Could not release slot {}: {}", slotId, e.getMessage());
        }
    }
}

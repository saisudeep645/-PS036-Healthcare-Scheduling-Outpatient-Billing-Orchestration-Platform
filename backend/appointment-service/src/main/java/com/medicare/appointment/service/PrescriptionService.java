package com.medicare.appointment.service;

import com.medicare.appointment.dto.CompleteRequest;
import com.medicare.appointment.dto.MedicineDto;
import com.medicare.appointment.dto.SendResult;
import com.medicare.appointment.model.Appointment;
import com.medicare.appointment.model.AppointmentStatus;
import com.medicare.appointment.model.Medicine;
import com.medicare.appointment.model.Prescription;
import com.medicare.appointment.repository.AppointmentRepository;
import com.medicare.appointment.repository.PrescriptionRepository;
import com.medicare.appointment.security.AuthUser;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.List;

/** Issues and serves prescriptions (medical receipts) for ONLINE and OFFLINE consultations. */
@Service
@RequiredArgsConstructor
public class PrescriptionService {
    private final PrescriptionRepository repo;
    private final AppointmentRepository appointments;
    private final NotificationService notifier;

    /** Creates (or replaces) the prescription of a consultation and delivers it to the patient. */
    @Transactional
    public Prescription issue(Appointment a, CompleteRequest r) {
        Prescription p = repo.findByAppointmentId(a.getId()).orElseGet(Prescription::new);
        p.setAppointmentId(a.getId());
        p.setPatientId(a.getPatientId());
        p.setPatientName(a.getPatientName());
        p.setPatientEmail(a.getPatientEmail());
        p.setDoctorId(a.getDoctorId());
        p.setDoctorName(a.getDoctorName());
        p.setDoctorEmail(a.getDoctorEmail());
        p.setSpecialization(a.getSpecialization());
        p.setFacility(a.getFacility());
        p.setHospitalId(a.getHospitalId());
        p.setConsultationMode(a.getConsultationMode() == null ? "OFFLINE" : a.getConsultationMode());
        p.setConsultationTime(a.getAppointmentTime());
        p.setDiagnosis(clean(r.diagnosis()));
        p.setTests(clean(r.tests()));
        p.setAdvice(clean(r.advice()));
        p.setFollowUpDate(r.followUpDate());
        p.setIssuedAt(LocalDateTime.now());

        p.getMedicines().clear();
        if (r.medicines() != null) {
            for (MedicineDto m : r.medicines()) {
                if (m == null || m.name() == null || m.name().isBlank()) continue;
                p.getMedicines().add(new Medicine(m.name().trim(), clean(m.dosage()), clean(m.frequency()),
                        clean(m.duration()), clean(m.instructions())));
            }
        }
        p = repo.save(p);
        if (p.getReceiptNo() == null) {
            p.setReceiptNo(String.format("RX-%d-%06d", LocalDateTime.now().getYear(), p.getId()));
            p = repo.save(p);
        }
        if (notifier.prescriptionIssued(a, p)) {
            p.setEmailedAt(LocalDateTime.now());
            p = repo.save(p);
        }
        return p;
    }

    /** Doctor edits / adds the prescription after the consultation was already completed. */
    @Transactional
    public Prescription upsert(Long appointmentId, CompleteRequest r, AuthUser user) {
        Appointment a = appointment(appointmentId);
        if ("DOCTOR".equals(user.role()) && !a.getDoctorEmail().equalsIgnoreCase(user.email())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "This is not your appointment");
        }
        if (a.getStatus() != AppointmentStatus.COMPLETED) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Complete the consultation before issuing a prescription");
        }
        if (r == null || !r.hasContent()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Add a diagnosis, medicines or advice");
        }
        return issue(a, r);
    }

    public Prescription getFor(Long appointmentId, AuthUser user) {
        Appointment a = appointment(appointmentId);
        assertCanView(a.getPatientId(), a.getDoctorEmail(), user);
        return repo.findByAppointmentId(appointmentId).orElseThrow(() ->
                new ResponseStatusException(HttpStatus.NOT_FOUND, "No prescription has been issued for this appointment yet"));
    }

    public List<Prescription> list(AuthUser user) {
        return switch (user.role()) {
            case "PATIENT" -> repo.findByPatientIdOrderByIssuedAtDesc(user.id());
            case "DOCTOR" -> repo.findByDoctorEmailIgnoreCaseOrderByIssuedAtDesc(user.email());
            case "RECEPTIONIST", "FACILITY_ADMIN", "ADMIN", "SUPER_ADMIN" -> repo.findAllByOrderByIssuedAtDesc();
            default -> throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You cannot view prescriptions");
        };
    }

    @Transactional
    public SendResult resend(Long appointmentId, AuthUser user) {
        Prescription p = getFor(appointmentId, user);
        if (p.getPatientEmail() == null || p.getPatientEmail().isBlank()) {
            return new SendResult(false, null, "No e-mail address is on file for this patient");
        }
        boolean ok = notifier.resendPrescriptionEmail(p);
        if (ok) {
            p.setEmailedAt(LocalDateTime.now());
            repo.save(p);
        }
        return new SendResult(ok, p.getPatientEmail(), ok ? "Prescription sent to " + p.getPatientEmail()
                : "E-mail is not configured on the server, so it could not be sent. You can still print or download it.");
    }

    // ------------------------------------------------------------------ helpers
    private Appointment appointment(Long id) {
        return appointments.findById(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Appointment not found"));
    }

    private static void assertCanView(Long patientId, String doctorEmail, AuthUser user) {
        boolean ok = switch (user.role()) {
            case "PATIENT" -> patientId != null && patientId.equals(user.id());
            case "DOCTOR" -> doctorEmail != null && doctorEmail.equalsIgnoreCase(user.email());
            case "RECEPTIONIST", "FACILITY_ADMIN", "ADMIN", "SUPER_ADMIN" -> true;
            default -> false;
        };
        if (!ok) throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You cannot view this prescription");
    }

    private static String clean(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }
}

package com.medicare.appointment.service;

import com.medicare.appointment.model.Appointment;
import com.medicare.appointment.model.Medicine;
import com.medicare.appointment.model.Notification;
import com.medicare.appointment.model.Prescription;
import com.medicare.appointment.repository.NotificationRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Locale;

/**
 * Delivers events to people: always as an in-app notification (bell icon) and, when SMTP is configured
 * (spring.mail.host), also by e-mail. Without SMTP the e-mail is logged instead, so the app still runs locally.
 * Notification problems never break booking or consultation flows.
 */
@Service
@Slf4j
public class NotificationService {
    private static final DateTimeFormatter WHEN = DateTimeFormatter.ofPattern("dd MMM yyyy, hh:mm a", Locale.ENGLISH);

    private final NotificationRepository repo;
    private final ObjectProvider<JavaMailSender> mailProvider;

    @Value("${medicare.mail.from:no-reply@medicare.local}")
    private String from;

    public NotificationService(NotificationRepository repo, ObjectProvider<JavaMailSender> mailProvider) {
        this.repo = repo;
        this.mailProvider = mailProvider;
    }

    // ------------------------------------------------------------------ events
    public void bookingConfirmed(Appointment a) {
        boolean online = isOnline(a);
        String where = online ? "Video consultation. Join link: " + a.getMeetingLink()
                : "In-person visit at " + nz(a.getFacility());
        String body = "Hello " + nz(a.getPatientName()) + ",\n\nYour appointment is confirmed.\n\n"
                + "Doctor: " + nz(a.getDoctorName()) + " (" + nz(a.getSpecialization()) + ")\n"
                + "When: " + a.getAppointmentTime().format(WHEN) + "\n"
                + where + "\nFee: Rs. " + a.getFee() + "\nBooking no: " + a.getId() + "\n\n"
                + "After the consultation your prescription / medical receipt will be sent to you here and by e-mail.\n";
        notify(a.getPatientEmail(), "BOOKING", "Appointment confirmed",
                "With " + nz(a.getDoctorName()) + " on " + a.getAppointmentTime().format(WHEN)
                        + (online ? " (video consultation)" : " at " + nz(a.getFacility())), a.getId());
        email(a.getPatientEmail(), "MediCare: appointment confirmed with " + nz(a.getDoctorName()), body);
        notify(a.getDoctorEmail(), "BOOKING", "New " + (online ? "video" : "in-person") + " appointment",
                nz(a.getPatientName()) + " on " + a.getAppointmentTime().format(WHEN), a.getId());
    }

    public void cancelled(Appointment a) {
        notify(a.getPatientEmail(), "CANCELLED", "Appointment cancelled",
                "Your appointment with " + nz(a.getDoctorName()) + " on " + a.getAppointmentTime().format(WHEN) + " was cancelled.", a.getId());
        notify(a.getDoctorEmail(), "CANCELLED", "Appointment cancelled",
                nz(a.getPatientName()) + " - " + a.getAppointmentTime().format(WHEN), a.getId());
        email(a.getPatientEmail(), "MediCare: appointment cancelled",
                "Your appointment with " + nz(a.getDoctorName()) + " on " + a.getAppointmentTime().format(WHEN) + " has been cancelled.\n");
    }

    public void rescheduled(Appointment a) {
        notify(a.getPatientEmail(), "RESCHEDULED", "Appointment rescheduled",
                "New time with " + nz(a.getDoctorName()) + ": " + a.getAppointmentTime().format(WHEN), a.getId());
        notify(a.getDoctorEmail(), "RESCHEDULED", "Appointment rescheduled",
                nz(a.getPatientName()) + " - now " + a.getAppointmentTime().format(WHEN), a.getId());
        email(a.getPatientEmail(), "MediCare: appointment rescheduled",
                "Your appointment with " + nz(a.getDoctorName()) + " is now on " + a.getAppointmentTime().format(WHEN)
                        + (isOnline(a) ? "\nJoin link: " + a.getMeetingLink() : "") + "\n");
    }

    public void consultationCompleted(Appointment a) {
        notify(a.getPatientEmail(), "COMPLETED", "Consultation completed",
                "Your consultation with " + nz(a.getDoctorName()) + " is complete. Your invoice will appear under Invoices.", a.getId());
    }

    /** In-app + e-mail copy of the prescription. Returns true when the e-mail was really sent. */
    public boolean prescriptionIssued(Appointment a, Prescription p) {
        notify(a.getPatientEmail(), "PRESCRIPTION", "Your prescription is ready",
                "Receipt " + p.getReceiptNo() + " from " + nz(a.getDoctorName()) + ". Open Prescriptions to view or download it.", a.getId());
        return email(p.getPatientEmail(), "MediCare prescription " + p.getReceiptNo() + " - " + nz(p.getDoctorName()),
                prescriptionText(p));
    }

    /** Re-send only the e-mail (the patient asked for another copy). */
    public boolean resendPrescriptionEmail(Prescription p) {
        return email(p.getPatientEmail(), "MediCare prescription " + p.getReceiptNo() + " - " + nz(p.getDoctorName()),
                prescriptionText(p));
    }

    // ------------------------------------------------------------------ plumbing
    public void notify(String userEmail, String type, String title, String message, Long appointmentId) {
        if (userEmail == null || userEmail.isBlank()) return;
        try {
            Notification n = new Notification();
            n.setUserEmail(userEmail.trim().toLowerCase(Locale.ROOT));
            n.setType(type);
            n.setTitle(title);
            n.setMessage(message.length() > 1000 ? message.substring(0, 1000) : message);
            n.setAppointmentId(appointmentId);
            repo.save(n);
        } catch (Exception e) {
            log.warn("Could not store notification for {}: {}", userEmail, e.getMessage());
        }
    }

    boolean email(String to, String subject, String body) {
        if (to == null || to.isBlank()) return false;
        JavaMailSender sender = mailProvider.getIfAvailable();
        if (sender == null) {
            log.info("[e-mail not configured - set SPRING_MAIL_HOST to really send] to={} subject={}", to, subject);
            return false;
        }
        try {
            SimpleMailMessage m = new SimpleMailMessage();
            m.setFrom(from);
            m.setTo(to);
            m.setSubject(subject);
            m.setText(body);
            sender.send(m);
            return true;
        } catch (Exception e) {
            log.warn("E-mail to {} failed: {}", to, e.getMessage());
            return false;
        }
    }

    static String prescriptionText(Prescription p) {
        StringBuilder sb = new StringBuilder();
        sb.append("Hello ").append(nz(p.getPatientName())).append(",\n\n")
          .append("Here is your medical receipt / prescription from your ")
          .append("ONLINE".equals(p.getConsultationMode()) ? "video consultation" : "hospital visit")
          .append(" with ").append(nz(p.getDoctorName())).append(" (").append(nz(p.getSpecialization())).append(")")
          .append(p.getFacility() == null ? "" : " at " + p.getFacility()).append(".\n\n")
          .append("Receipt no : ").append(nz(p.getReceiptNo())).append('\n');
        if (p.getConsultationTime() != null) sb.append("Date       : ").append(p.getConsultationTime().format(WHEN)).append('\n');
        if (p.getDiagnosis() != null && !p.getDiagnosis().isBlank()) sb.append("\nDiagnosis:\n  ").append(p.getDiagnosis()).append('\n');
        List<Medicine> meds = p.getMedicines();
        if (meds != null && !meds.isEmpty()) {
            sb.append("\nMedicines:\n");
            int i = 1;
            for (Medicine m : meds) {
                sb.append("  ").append(i++).append(". ").append(nz(m.getName()));
                String detail = join(m.getDosage(), m.getFrequency(), m.getDuration());
                if (!detail.isEmpty()) sb.append(" - ").append(detail);
                if (m.getInstructions() != null && !m.getInstructions().isBlank()) sb.append(" (").append(m.getInstructions()).append(")");
                sb.append('\n');
            }
        }
        if (p.getTests() != null && !p.getTests().isBlank()) sb.append("\nTests advised:\n  ").append(p.getTests()).append('\n');
        if (p.getAdvice() != null && !p.getAdvice().isBlank()) sb.append("\nAdvice:\n  ").append(p.getAdvice()).append('\n');
        if (p.getFollowUpDate() != null) sb.append("\nFollow-up on: ").append(p.getFollowUpDate()).append('\n');
        sb.append("\nYou can view and print this prescription any time under Prescriptions in MediCare.\n")
          .append("Take medicines only as advised by your doctor. In an emergency call your local emergency number.\n");
        return sb.toString();
    }

    private static String join(String... parts) {
        StringBuilder sb = new StringBuilder();
        for (String s : parts) {
            if (s != null && !s.isBlank()) {
                if (sb.length() > 0) sb.append(", ");
                sb.append(s.trim());
            }
        }
        return sb.toString();
    }

    private static boolean isOnline(Appointment a) {
        return "ONLINE".equals(a.getConsultationMode());
    }

    private static String nz(String s) {
        return s == null ? "" : s;
    }
}

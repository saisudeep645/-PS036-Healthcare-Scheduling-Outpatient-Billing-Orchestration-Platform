package com.medicare.appointment;

import com.medicare.appointment.client.BillingClient;
import com.medicare.appointment.client.DoctorClient;
import com.medicare.appointment.dto.BookingRequest;
import com.medicare.appointment.dto.SlotInfo;
import com.medicare.appointment.model.Appointment;
import com.medicare.appointment.model.AppointmentStatus;
import com.medicare.appointment.repository.AppointmentRepository;
import com.medicare.appointment.security.AuthUser;
import com.medicare.appointment.service.NotificationService;
import com.medicare.appointment.service.PrescriptionService;
import com.medicare.appointment.service.AppointmentService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AppointmentServiceTest {
    @Mock AppointmentRepository repo;
    @Mock DoctorClient doctorClient;
    @Mock BillingClient billingClient;
    @Mock NotificationService notifier;
    @Mock PrescriptionService prescriptions;
    @InjectMocks AppointmentService service;

    private final AuthUser patient = new AuthUser(9L, "p@x.com", "Pat", "PATIENT");

    private SlotInfo slot() {
        return new SlotInfo(5L, 1L, "Dr A", "a@x.com", "Cardiology", "Main", new BigDecimal("500"),
                LocalDate.now().plusDays(1), LocalTime.of(10, 0), LocalTime.of(10, 30),
                3L, new BigDecimal("350"), "ONLINE,OFFLINE");
    }

    @Test
    void patientBookingReservesSlotWithDoctorServiceAndSavesAppointment() {
        when(doctorClient.reserve(5L)).thenReturn(slot());
        when(repo.existsByPatientIdAndAppointmentTimeAndStatus(anyLong(), any(), any())).thenReturn(false);
        when(repo.save(any(Appointment.class))).thenAnswer(i -> i.getArgument(0));

        Appointment a = service.book(new BookingRequest(5L, null, null, null, "checkup", null, "chest pain"), patient);

        assertEquals(AppointmentStatus.BOOKED, a.getStatus());
        assertEquals(9L, a.getPatientId());
        assertEquals(500, a.getFee().intValue());
    }

    @Test
    void duplicateAppointmentForPatientReleasesTheReservedSlot() {
        when(doctorClient.reserve(5L)).thenReturn(slot());
        when(repo.existsByPatientIdAndAppointmentTimeAndStatus(anyLong(), any(), any())).thenReturn(true);

        assertThrows(ResponseStatusException.class,
                () -> service.book(new BookingRequest(5L, null, null, null, null, null, null), patient));
        verify(doctorClient).release(5L);
    }

    @Test
    void onlineBookingUsesOnlineFeeAndCreatesVideoLink() {
        when(doctorClient.reserve(5L)).thenReturn(slot());
        when(repo.existsByPatientIdAndAppointmentTimeAndStatus(anyLong(), any(), any())).thenReturn(false);
        when(repo.save(any(Appointment.class))).thenAnswer(i -> i.getArgument(0));

        Appointment a = service.book(new BookingRequest(5L, null, null, null, null, "online", "fever"), patient);

        assertEquals("ONLINE", a.getConsultationMode());
        assertEquals(350, a.getFee().intValue());
        org.junit.jupiter.api.Assertions.assertNotNull(a.getMeetingLink());
        assertEquals(3L, a.getHospitalId());
    }

    @Test
    void unsupportedModeIsRejectedAndSlotReleased() {
        SlotInfo offlineOnly = new SlotInfo(5L, 1L, "Dr A", "a@x.com", "Cardiology", "Main", new BigDecimal("500"),
                LocalDate.now().plusDays(1), LocalTime.of(10, 0), LocalTime.of(10, 30), 3L, null, "OFFLINE");
        when(doctorClient.reserve(5L)).thenReturn(offlineOnly);
        when(repo.existsByPatientIdAndAppointmentTimeAndStatus(anyLong(), any(), any())).thenReturn(false);

        assertThrows(ResponseStatusException.class,
                () -> service.book(new BookingRequest(5L, null, null, null, null, "ONLINE", null), patient));
        verify(doctorClient).release(5L);
    }
}

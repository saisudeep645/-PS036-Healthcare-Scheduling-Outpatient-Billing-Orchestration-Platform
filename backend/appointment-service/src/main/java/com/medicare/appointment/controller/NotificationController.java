package com.medicare.appointment.controller;

import io.swagger.v3.oas.annotations.tags.Tag;

import com.medicare.appointment.model.Notification;
import com.medicare.appointment.repository.NotificationRepository;
import com.medicare.appointment.security.AuthUser;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

/** The signed-in user's own notifications (bell icon). */
@Tag(name = "8. Notifications", description = "In-app notifications")
@RestController
@RequestMapping("/api/appointments/notifications")
@RequiredArgsConstructor
public class NotificationController {
    private final NotificationRepository repo;

    @GetMapping
    public List<Notification> mine(@AuthenticationPrincipal AuthUser user) {
        return repo.findTop30ByUserEmailIgnoreCaseOrderByCreatedAtDesc(user.email());
    }

    @PatchMapping("/{id}/read")
    public ResponseEntity<Void> read(@PathVariable Long id, @AuthenticationPrincipal AuthUser user) {
        Notification n = repo.findById(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Notification not found"));
        if (!n.getUserEmail().equalsIgnoreCase(user.email())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Not your notification");
        }
        n.setSeen(true);
        repo.save(n);
        return ResponseEntity.noContent().build();
    }

    @PatchMapping("/read-all")
    public ResponseEntity<Void> readAll(@AuthenticationPrincipal AuthUser user) {
        repo.markAllSeen(user.email());
        return ResponseEntity.noContent().build();
    }
}

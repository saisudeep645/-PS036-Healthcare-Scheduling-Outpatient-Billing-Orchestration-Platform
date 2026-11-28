package com.medicare.auth.controller;

import io.swagger.v3.oas.annotations.tags.Tag;

import com.medicare.auth.dto.RegisterRequest;
import com.medicare.auth.dto.ResetPasswordRequest;
import com.medicare.auth.dto.UserRequest;
import com.medicare.auth.dto.UserResponse;
import com.medicare.auth.model.Role;
import com.medicare.auth.model.User;
import com.medicare.auth.repository.UserRepository;
import com.medicare.auth.security.AuthUser;
import com.medicare.auth.service.AuthService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.EnumSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * Account administration.
 * SUPER_ADMIN: every role.  ADMIN: every role except ADMIN / SUPER_ADMIN.
 * FACILITY_ADMIN: may only onboard DOCTOR and RECEPTIONIST accounts.
 * Accounts created or reset here must set their own password at first login.
 */
@Tag(name = "2. Users (admin)", description = "Account administration by role")
@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
public class UserController {
    private static final Set<Role> PRIVILEGED = EnumSet.of(Role.ADMIN, Role.SUPER_ADMIN);
    private static final Set<Role> FACILITY_CAN_CREATE = EnumSet.of(Role.DOCTOR, Role.RECEPTIONIST);
    private final UserRepository users;
    private final AuthService authService;
    private final PasswordEncoder encoder;

    private void assertCanCreate(AuthUser actor, Role target) {
        boolean ok = switch (actor.role()) {
            case "SUPER_ADMIN" -> true;
            case "ADMIN" -> !PRIVILEGED.contains(target);
            case "FACILITY_ADMIN" -> FACILITY_CAN_CREATE.contains(target);
            default -> false;
        };
        if (!ok) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You are not allowed to create this type of account");
        }
    }

    private void assertCanManage(AuthUser actor, Role target) {
        if (!"SUPER_ADMIN".equals(actor.role()) && PRIVILEGED.contains(target)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only a Super Admin can manage administrator accounts");
        }
    }

    private User find(Long id) {
        return users.findById(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN')")
    public List<UserResponse> all() {
        return users.findAll(Sort.by("id")).stream().map(UserResponse::from).toList();
    }

    @GetMapping("/patients")
    @PreAuthorize("hasAnyRole('RECEPTIONIST','FACILITY_ADMIN','ADMIN','SUPER_ADMIN')")
    public List<UserResponse> patients() {
        return users.findByRole(Role.PATIENT).stream().map(UserResponse::from).toList();
    }

    @PostMapping("/patients")
    @PreAuthorize("hasAnyRole('RECEPTIONIST','FACILITY_ADMIN','ADMIN','SUPER_ADMIN')")
    public ResponseEntity<UserResponse> registerPatient(@Valid @RequestBody RegisterRequest r) {
        User u = authService.createUser(r.name(), r.email(), r.password(), Role.PATIENT, true);
        return ResponseEntity.status(201).body(UserResponse.from(u));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('FACILITY_ADMIN','ADMIN','SUPER_ADMIN')")
    public ResponseEntity<UserResponse> create(@AuthenticationPrincipal AuthUser actor, @Valid @RequestBody UserRequest r) {
        assertCanCreate(actor, r.role());
        User u = authService.createUser(r.name(), r.email(), r.password(), r.role(), true);
        return ResponseEntity.status(201).body(UserResponse.from(u));
    }

    @PatchMapping("/{id}/role")
    @PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN')")
    public UserResponse changeRole(@AuthenticationPrincipal AuthUser actor, @PathVariable Long id,
                                   @RequestBody Map<String, String> body) {
        User u = find(id);
        Role newRole;
        try {
            newRole = Role.valueOf(String.valueOf(body.get("role")));
        } catch (IllegalArgumentException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unknown role");
        }
        if (u.getId().equals(actor.id())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "You cannot change your own role");
        }
        assertCanManage(actor, u.getRole());
        assertCanManage(actor, newRole);
        u.setRole(newRole);
        return UserResponse.from(users.save(u));
    }

    @PatchMapping("/{id}/enabled")
    @PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN')")
    public UserResponse setEnabled(@AuthenticationPrincipal AuthUser actor, @PathVariable Long id,
                                   @RequestBody Map<String, Boolean> body) {
        User u = find(id);
        if (u.getId().equals(actor.id())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "You cannot disable your own account");
        }
        assertCanManage(actor, u.getRole());
        u.setEnabled(Boolean.TRUE.equals(body.get("enabled")));
        return UserResponse.from(users.save(u));
    }

    /** Sets a temporary password (the user must change it at next login) and clears any login lock-out. */
    @PatchMapping("/{id}/password")
    @PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN')")
    public UserResponse resetPassword(@AuthenticationPrincipal AuthUser actor, @PathVariable Long id,
                                      @Valid @RequestBody ResetPasswordRequest r) {
        User u = find(id);
        if (u.getId().equals(actor.id())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Use Account > Change password for your own login");
        }
        assertCanManage(actor, u.getRole());
        u.setPasswordHash(encoder.encode(r.password()));
        u.setMustChangePassword(true);
        authService.unlock(u.getEmail());
        return UserResponse.from(users.save(u));
    }
}

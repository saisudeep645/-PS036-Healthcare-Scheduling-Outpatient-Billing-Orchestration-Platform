package com.medicare.auth.service;

import com.medicare.auth.dto.AuthResponse;
import com.medicare.auth.dto.ChangePasswordRequest;
import com.medicare.auth.dto.LoginRequest;
import com.medicare.auth.dto.RegisterRequest;
import com.medicare.auth.model.Role;
import com.medicare.auth.model.User;
import com.medicare.auth.repository.UserRepository;
import com.medicare.auth.security.AuthUser;
import com.medicare.auth.security.JwtService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.DisabledException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
@RequiredArgsConstructor
public class AuthService {
    private final UserRepository users;
    private final PasswordEncoder encoder;
    private final AuthenticationManager authManager;
    private final JwtService jwt;
    private final LoginAttemptService attempts;

    /** Public self-registration can only ever create a PATIENT. */
    public AuthResponse register(RegisterRequest r) {
        return toResponse(createUser(r.name(), r.email(), r.password(), Role.PATIENT, false));
    }

    /** @param mustChange true when an administrator / staff member sets the first password on someone's behalf. */
    public User createUser(String name, String email, String password, Role role, boolean mustChange) {
        String e = email.trim().toLowerCase();
        if (users.existsByEmail(e)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This email is already registered");
        }
        User u = new User();
        u.setName(name.trim());
        u.setEmail(e);
        u.setPasswordHash(encoder.encode(password));
        u.setRole(role);
        u.setMustChangePassword(mustChange);
        return users.save(u);
    }

    public AuthResponse login(LoginRequest r) {
        String email = r.email().trim().toLowerCase();
        attempts.assertNotLocked(email);
        try {
            authManager.authenticate(new UsernamePasswordAuthenticationToken(email, r.password()));
        } catch (DisabledException ex) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "This account has been disabled");
        } catch (AuthenticationException ex) {
            attempts.failed(email);
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid email or password");
        }
        attempts.succeeded(email);
        return toResponse(users.findByEmail(email).orElseThrow());
    }

    public AuthResponse changePassword(AuthUser actor, ChangePasswordRequest r) {
        User u = users.findById(actor.id())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Account not found"));
        if (!encoder.matches(r.currentPassword(), u.getPasswordHash())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Current password is incorrect");
        }
        if (encoder.matches(r.newPassword(), u.getPasswordHash())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Choose a password different from the current one");
        }
        u.setPasswordHash(encoder.encode(r.newPassword()));
        u.setMustChangePassword(false);
        return toResponse(users.save(u));
    }

    public void unlock(String email) {
        attempts.clear(email.trim().toLowerCase());
    }

    private AuthResponse toResponse(User u) {
        return new AuthResponse(jwt.generateToken(u), u.getId(), u.getName(), u.getEmail(), u.getRole().name(),
                u.isPasswordChangeRequired());
    }
}

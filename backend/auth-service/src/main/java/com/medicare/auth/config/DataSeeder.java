package com.medicare.auth.config;

import com.medicare.auth.model.Role;
import com.medicare.auth.model.User;
import com.medicare.auth.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

/**
 * First-run bootstrap. A brand-new installation has NO users, so exactly one Super Admin is created
 * (only when no Super Admin exists yet). Everyone else is added from the app (Control centre > Users).
 * Change the defaults with MEDICARE_ADMIN_EMAIL / MEDICARE_ADMIN_PASSWORD / MEDICARE_ADMIN_NAME before first start.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class DataSeeder implements CommandLineRunner {
    private final UserRepository users;
    private final PasswordEncoder encoder;

    @Value("${medicare.bootstrap.admin-name:MediCare Super Admin}")
    private String adminName;
    @Value("${medicare.bootstrap.admin-email:superadmin@medicare.com}")
    private String adminEmail;
    @Value("${medicare.bootstrap.admin-password}")
    private String adminPassword;

    @Override
    public void run(String... args) {
        if (users.existsByRole(Role.SUPER_ADMIN)) return;
        User u = new User();
        u.setName(adminName);
        u.setEmail(adminEmail.trim().toLowerCase());
        u.setPasswordHash(encoder.encode(adminPassword));
        u.setRole(Role.SUPER_ADMIN);
        users.save(u);
        log.info("First start: created Super Admin account {}", u.getEmail());
    }
}

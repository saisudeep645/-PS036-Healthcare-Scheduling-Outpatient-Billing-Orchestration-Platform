package com.medicare.appointment.security;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.filter.OncePerRequestFilter;

import javax.crypto.SecretKey;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.List;

/** Validates the JWT issued by auth-service and builds the Spring Security context (role-based). */
public class JwtAuthFilter extends OncePerRequestFilter {
    private final SecretKey key;
    private final String internalKey;

    public JwtAuthFilter(String secret, String internalKey) {
        this.key = Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8));
        this.internalKey = internalKey;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        String internal = request.getHeader("X-Internal-Key");
        String header = request.getHeader("Authorization");
        if (internalKey != null && !internalKey.isBlank() && internalKey.equals(internal)) {
            AuthUser svc = new AuthUser(0L, "internal", "internal", "INTERNAL");
            SecurityContextHolder.getContext().setAuthentication(new UsernamePasswordAuthenticationToken(
                    svc, null, List.of(new SimpleGrantedAuthority("ROLE_INTERNAL"))));
        } else if (header != null && header.startsWith("Bearer ")) {
            try {
                Claims c = Jwts.parser().verifyWith(key).build().parseSignedClaims(header.substring(7)).getPayload();
                String role = String.valueOf(c.get("role"));
                Object uid = c.get("uid");
                long id = uid instanceof Number n ? n.longValue() : 0L;
                AuthUser user = new AuthUser(id, c.getSubject(), String.valueOf(c.get("name")), role);
                SecurityContextHolder.getContext().setAuthentication(new UsernamePasswordAuthenticationToken(
                        user, null, List.of(new SimpleGrantedAuthority("ROLE_" + role))));
            } catch (Exception e) {
                SecurityContextHolder.clearContext();
            }
        }
        chain.doFilter(request, response);
    }
}

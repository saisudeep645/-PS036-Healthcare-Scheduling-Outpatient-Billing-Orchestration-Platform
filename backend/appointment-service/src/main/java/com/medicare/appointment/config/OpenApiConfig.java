package com.medicare.appointment.config;

import io.swagger.v3.oas.annotations.security.SecurityRequirements;
import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.security.SecurityRequirement;
import io.swagger.v3.oas.models.security.SecurityScheme;
import io.swagger.v3.oas.models.servers.Server;
import org.springdoc.core.customizers.OperationCustomizer;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.access.prepost.PreAuthorize;

import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Swagger / OpenAPI setup: JWT "Authorize" button and an automatic "Allowed roles" line on every endpoint
 * (read from the @PreAuthorize annotation, so the docs can never drift from the real rules).
 * Open Swagger UI at http://localhost:8080/swagger-ui.html (all services, through the gateway).
 */
@Configuration
public class OpenApiConfig {
    private static final String SCHEME = "bearerAuth";
    private static final Pattern ROLE = Pattern.compile("'([A-Z_]+)'");

    @Bean
    public OpenAPI medicareOpenApi() {
        return new OpenAPI()
                .info(new Info().title("MediCare - Appointments API").version("1.0.0").description("Booking, reschedule, cancel, complete, prescriptions and notifications.\n\n"
                        + "**How to authorize:** call `POST /api/auth/login`, copy the `token` from the response, "
                        + "click the green **Authorize** button and paste the token (without the word Bearer)."))
                // "/" = same host the page was loaded from, so Try-it-out goes through the API gateway on :8080
                .servers(List.of(new Server().url("/").description("Current host (API gateway)")))
                .components(new Components().addSecuritySchemes(SCHEME, new SecurityScheme()
                        .type(SecurityScheme.Type.HTTP).scheme("bearer").bearerFormat("JWT")))
                .addSecurityItem(new SecurityRequirement().addList(SCHEME));
    }

    @Bean
    public OperationCustomizer allowedRoles() {
        return (operation, handlerMethod) -> {
            String roles;
            if (handlerMethod.hasMethodAnnotation(SecurityRequirements.class)) {
                roles = "**Public** - no login needed.";
            } else {
                PreAuthorize pre = handlerMethod.getMethodAnnotation(PreAuthorize.class);
                if (pre == null) {
                    roles = "**Any logged-in user** (data is scoped to the caller where relevant).";
                } else {
                    Set<String> found = new LinkedHashSet<>();
                    Matcher m = ROLE.matcher(pre.value());
                    while (m.find()) found.add(m.group(1));
                    if (found.isEmpty()) found.add(pre.value());
                    roles = "**Allowed roles:** " + String.join(", ", new ArrayList<>(found));
                }
            }
            String old = operation.getDescription();
            operation.setDescription(roles + (old == null || old.isBlank() ? "" : "\n\n" + old));
            return operation;
        };
    }
}

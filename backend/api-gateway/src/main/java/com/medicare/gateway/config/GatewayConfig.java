package com.medicare.gateway.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.cloud.gateway.route.RouteLocator;
import org.springframework.cloud.gateway.route.builder.RouteLocatorBuilder;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.reactive.CorsWebFilter;
import org.springframework.web.cors.reactive.UrlBasedCorsConfigurationSource;

import java.util.Arrays;
import java.util.List;

/** Routes every /api request (and the Swagger documents) to a service registered in Eureka (lb:// = client-side load balancing) and sets CORS. */
@Configuration
public class GatewayConfig {

    @Bean
    public RouteLocator routes(RouteLocatorBuilder builder) {
        return builder.routes()
                .route("auth-service", r -> r.path("/api/auth/**", "/api/users/**").uri("lb://AUTH-SERVICE"))
                .route("doctor-service", r -> r.path("/api/doctors/**", "/api/hospitals/**").uri("lb://DOCTOR-SERVICE"))
                .route("appointment-service", r -> r.path("/api/appointments/**").uri("lb://APPOINTMENT-SERVICE"))
                .route("billing-service", r -> r.path("/api/billing/**").uri("lb://BILLING-SERVICE"))
                // Swagger: each service's OpenAPI document is exposed under /docs/<name>/v3/api-docs
                .route("docs-auth", r -> r.path("/docs/auth/v3/api-docs").filters(f -> f.setPath("/v3/api-docs")).uri("lb://AUTH-SERVICE"))
                .route("docs-doctor", r -> r.path("/docs/doctor/v3/api-docs").filters(f -> f.setPath("/v3/api-docs")).uri("lb://DOCTOR-SERVICE"))
                .route("docs-appointment", r -> r.path("/docs/appointment/v3/api-docs").filters(f -> f.setPath("/v3/api-docs")).uri("lb://APPOINTMENT-SERVICE"))
                .route("docs-billing", r -> r.path("/docs/billing/v3/api-docs").filters(f -> f.setPath("/v3/api-docs")).uri("lb://BILLING-SERVICE"))
                .build();
    }

    /**
     * CORS is configured in code (not in properties) so it keeps working across Spring Cloud Gateway versions.
     * Add your deployed front-end URL via the CORS_ORIGINS environment variable (comma separated).
     */
    @Bean
    @Order(Ordered.HIGHEST_PRECEDENCE)
    public CorsWebFilter corsWebFilter(
            @Value("${medicare.cors.allowed-origins:http://localhost:5173,http://127.0.0.1:5173}") String origins) {
        CorsConfiguration cfg = new CorsConfiguration();
        List<String> allowed = Arrays.stream(origins.split(",")).map(String::trim).filter(s -> !s.isEmpty()).toList();
        cfg.setAllowedOrigins(allowed);
        cfg.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        cfg.setAllowedHeaders(List.of("*"));
        cfg.setMaxAge(3600L);
        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", cfg);
        return new CorsWebFilter(source);
    }
}

package com.TDB_GRP4.jpo.config;

import java.io.IOException;
import java.util.List;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.oauth2.server.resource.authentication.JwtGrantedAuthoritiesConverter;
import org.springframework.security.oauth2.server.resource.web.BearerTokenResolver;
import org.springframework.security.oauth2.server.resource.web.DefaultBearerTokenResolver;
import org.springframework.security.web.AuthenticationEntryPoint;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.access.AccessDeniedHandler;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import com.TDB_GRP4.jpo.dto.ErreurResponse;

import jakarta.servlet.http.HttpServletResponse;
import tools.jackson.databind.json.JsonMapper;

/**
 * Règles de sécurité de l'API :
 * - /api/auth/** : public (login, inscription...)
 * - GET /api/evenements : public (consultation du programme)
 * - /api/quiz/** et /api/jeu/** : public (mini-jeux du site, sans compte)
 * - POST /api/questionnaire : public (avis anonyme sur la JPO)
 * - /api/admin/** : réservé aux admins
 * - /api/participant/** : réservé aux participants
 * - tout le reste : il faut être connecté (token JWT valide)
 */
@Configuration
public class SecurityConfig {

    private final JsonMapper jsonMapper;

    public SecurityConfig(JsonMapper jsonMapper) {
        this.jsonMapper = jsonMapper;
    }

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
            .csrf(csrf -> csrf.disable())
            .cors(Customizer.withDefaults())
            .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .authorizeHttpRequests(auth -> auth
                .requestMatchers("/api/auth/**", "/error").permitAll()
                .requestMatchers(HttpMethod.GET, "/api/evenements").permitAll()
                .requestMatchers("/api/quiz/**", "/api/jeu/**").permitAll()
                .requestMatchers(HttpMethod.POST, "/api/questionnaire").permitAll()
                .requestMatchers("/api/admin/**").hasRole("ADMIN")
                .requestMatchers("/api/participant/**").hasRole("PARTICIPANT")
                .anyRequest().authenticated())
            .oauth2ResourceServer(oauth -> oauth
                .bearerTokenResolver(lecteurDeToken())
                .jwt(jwt -> jwt.jwtAuthenticationConverter(jwtAuthenticationConverter()))
                .authenticationEntryPoint(nonAuthentifie())
                .accessDeniedHandler(accesRefuse()))
            .exceptionHandling(e -> e
                .authenticationEntryPoint(nonAuthentifie())
                .accessDeniedHandler(accesRefuse()));
        return http.build();
    }

    /**
     * Ignore le token sur les routes publiques (/api/auth/**, GET /api/evenements, /api/quiz/**,
     * /api/jeu/**, /api/questionnaire) : sinon un token expiré, encore stocké par le front, empêcherait de se reconnecter ou de jouer
     * (401).
     */
    private BearerTokenResolver lecteurDeToken() {
        DefaultBearerTokenResolver parDefaut = new DefaultBearerTokenResolver();
        return request -> {
            String chemin = request.getRequestURI().substring(request.getContextPath().length());
            boolean publique = chemin.equals("/api/evenements") || chemin.startsWith("/api/auth/")
                    || chemin.startsWith("/api/quiz/") || chemin.startsWith("/api/jeu/")
                    || chemin.equals("/api/questionnaire");
            return publique ? null : parDefaut.resolve(request);
        };
    }

    /** Lit le claim "role" du token (ex. "ADMIN") et en fait l'autorité "ROLE_ADMIN". */
    private JwtAuthenticationConverter jwtAuthenticationConverter() {
        JwtGrantedAuthoritiesConverter roles = new JwtGrantedAuthoritiesConverter();
        roles.setAuthoritiesClaimName("role");
        roles.setAuthorityPrefix("ROLE_");
        JwtAuthenticationConverter converter = new JwtAuthenticationConverter();
        converter.setJwtGrantedAuthoritiesConverter(roles);
        return converter;
    }

    /** Autorise le front React à appeler l'API depuis un autre port. */
    @Bean
    public CorsConfigurationSource corsConfigurationSource(
            @Value("${app.cors.allowed-origins}") List<String> origines) {
        CorsConfiguration config = new CorsConfiguration();
        config.setAllowedOrigins(origines);
        config.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        config.setAllowedHeaders(List.of("Authorization", "Content-Type"));
        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", config);
        return source;
    }

    private AuthenticationEntryPoint nonAuthentifie() {
        return (request, response, ex) ->
                ecrireErreur(response, HttpServletResponse.SC_UNAUTHORIZED, "Authentification requise");
    }

    private AccessDeniedHandler accesRefuse() {
        return (request, response, ex) ->
                ecrireErreur(response, HttpServletResponse.SC_FORBIDDEN, "Accès refusé");
    }

    private void ecrireErreur(HttpServletResponse response, int status, String message) throws IOException {
        response.setStatus(status);
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        response.setCharacterEncoding("UTF-8");
        response.getWriter().write(jsonMapper.writeValueAsString(new ErreurResponse(status, message, null)));
    }
}

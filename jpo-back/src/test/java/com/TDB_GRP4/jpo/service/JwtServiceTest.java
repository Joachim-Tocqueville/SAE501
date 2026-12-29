package com.TDB_GRP4.jpo.service;

import static org.junit.jupiter.api.Assertions.assertEquals;

import java.time.Duration;

import javax.crypto.SecretKey;

import org.junit.jupiter.api.Test;
import org.springframework.security.oauth2.jwt.Jwt;

import com.TDB_GRP4.jpo.config.JwtConfig;

class JwtServiceTest {

    private final JwtConfig config = new JwtConfig();
    private final SecretKey cle = JwtConfig.creerCle("secret-de-test-pour-les-tests-jwt-32-octets-minimum");
    private final JwtService jwtService = new JwtService(config.jwtEncoder(cle), 120, 1440);

    private Duration dureeDeVie(String role) {
        Jwt jwt = config.jwtDecoder(cle).decode(jwtService.genererToken("x@mail.fr", role));
        return Duration.between(jwt.getIssuedAt(), jwt.getExpiresAt());
    }

    @Test
    void tokenAdmin_expireApres2h() {
        assertEquals(Duration.ofMinutes(120), dureeDeVie("ADMIN"));
    }

    @Test
    void tokenParticipant_expireApres24h() {
        assertEquals(Duration.ofMinutes(1440), dureeDeVie("PARTICIPANT"));
    }
}

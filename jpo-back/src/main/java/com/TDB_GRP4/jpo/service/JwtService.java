package com.TDB_GRP4.jpo.service;

import java.time.Instant;
import java.time.temporal.ChronoUnit;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.stereotype.Service;

@Service
public class JwtService {

    private final JwtEncoder jwtEncoder;
    private final long expirationMinutesAdmin;
    private final long expirationMinutesParticipant;

    public JwtService(JwtEncoder jwtEncoder,
                      @Value("${app.jwt.expiration-minutes.admin}") long expirationMinutesAdmin,
                      @Value("${app.jwt.expiration-minutes.participant}") long expirationMinutesParticipant) {
        this.jwtEncoder = jwtEncoder;
        this.expirationMinutesAdmin = expirationMinutesAdmin;
        this.expirationMinutesParticipant = expirationMinutesParticipant;
    }

    /**
     * Crée un token signé contenant l'email (sujet) et le rôle de l'utilisateur.
     * Un token ne peut pas être révoqué avant son expiration : celui d'un admin
     * vit donc moins longtemps, pour limiter les dégâts s'il est volé.
     */
    public String genererToken(String email, String role) {
        long expirationMinutes = "ADMIN".equals(role) ? expirationMinutesAdmin : expirationMinutesParticipant;
        Instant maintenant = Instant.now();
        JwtClaimsSet claims = JwtClaimsSet.builder()
                .subject(email)
                .claim("role", role)
                .issuedAt(maintenant)
                .expiresAt(maintenant.plus(expirationMinutes, ChronoUnit.MINUTES))
                .build();
        JwsHeader header = JwsHeader.with(MacAlgorithm.HS256).build();
        return jwtEncoder.encode(JwtEncoderParameters.from(header, claims)).getTokenValue();
    }
}

package com.TDB_GRP4.jpo.config;

import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import org.junit.jupiter.api.Test;

class JwtConfigTest {

    @Test
    void secretTropCourt_leveException() {
        IllegalStateException e = assertThrows(IllegalStateException.class, () -> JwtConfig.creerCle("court"));
        assertTrue(e.getMessage().contains("32 octets"));
    }
}

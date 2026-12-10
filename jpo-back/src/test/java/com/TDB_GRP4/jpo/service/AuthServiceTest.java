package com.TDB_GRP4.jpo.service;

import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.password.PasswordEncoder;

import com.TDB_GRP4.jpo.dto.LoginRequest;
import com.TDB_GRP4.jpo.exception.IdentifiantsInvalidesException;
import com.TDB_GRP4.jpo.repository.PersonneRepository;

class AuthServiceTest {

    @Test
    void emailInconnu_compareQuandMemeUnHash_pourNePasReveler_lExistenceDuCompte() {
        PersonneRepository repo = mock(PersonneRepository.class);
        PasswordEncoder encoder = mock(PasswordEncoder.class);
        when(encoder.encode(anyString())).thenReturn("hash-factice");
        when(repo.findByEmailIgnoreCase("inconnu@mail.fr")).thenReturn(Optional.empty());
        AuthService service = new AuthService(repo, encoder, mock(JwtService.class));

        LoginRequest req = new LoginRequest();
        req.setEmail("inconnu@mail.fr");
        req.setPassword("nimporte");

        assertThrows(IdentifiantsInvalidesException.class, () -> service.connecter(req));
        verify(encoder).matches(eq("nimporte"), eq("hash-factice"));
    }
}

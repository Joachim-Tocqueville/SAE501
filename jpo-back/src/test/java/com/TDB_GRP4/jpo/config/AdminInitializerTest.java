package com.TDB_GRP4.jpo.config;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import com.TDB_GRP4.jpo.modele.Admin;
import com.TDB_GRP4.jpo.modele.Participant;
import com.TDB_GRP4.jpo.repository.AdminRepository;
import com.TDB_GRP4.jpo.repository.ParticipantRepository;
import com.TDB_GRP4.jpo.repository.PersonneRepository;

@DataJpaTest
class AdminInitializerTest {

    @Autowired private AdminRepository adminRepo;
    @Autowired private PersonneRepository personneRepo;
    @Autowired private ParticipantRepository participantRepo;

    private final PasswordEncoder encoder = new BCryptPasswordEncoder();

    private AdminInitializer initializer(String email, String password) {
        return new AdminInitializer(adminRepo, personneRepo, encoder, email, password);
    }

    @Test
    void premierDemarrage_creeAdminAvecMotDePasseHache() {
        initializer("admin@test.fr", "secret123").run(null);

        Admin a = adminRepo.findAll().get(0);
        assertEquals("admin@test.fr", a.getEmail());
        assertNotEquals("secret123", a.getPassword());
        assertTrue(encoder.matches("secret123", a.getPassword()));
    }

    @Test
    void deuxiemeDemarrage_neDupliquePas() {
        initializer("admin@test.fr", "secret123").run(null);
        initializer("admin@test.fr", "secret123").run(null);

        assertEquals(1, adminRepo.count());
    }

    @Test
    void proprietesVides_aucunAdminCree() {
        initializer("", "").run(null);

        assertEquals(0, adminRepo.count());
    }

    @Test
    void emailDejaPrisParUnParticipant_aucunAdminCree() {
        participantRepo.save(new Participant("p", "h", "admin@test.fr", "P", "P", null, false, false));

        initializer("admin@test.fr", "secret123").run(null);

        assertEquals(0, adminRepo.count());
    }
}

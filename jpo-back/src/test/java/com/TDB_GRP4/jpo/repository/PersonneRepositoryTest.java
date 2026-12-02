package com.TDB_GRP4.jpo.repository;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertInstanceOf;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.time.LocalDateTime;
import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.boot.jpa.test.autoconfigure.TestEntityManager;
import org.springframework.dao.DataIntegrityViolationException;

import com.TDB_GRP4.jpo.modele.Admin;
import com.TDB_GRP4.jpo.modele.Evenement;
import com.TDB_GRP4.jpo.modele.Inscription;
import com.TDB_GRP4.jpo.modele.Participant;
import com.TDB_GRP4.jpo.modele.Personne;

@DataJpaTest
class PersonneRepositoryTest {

    @Autowired private PersonneRepository personneRepository;
    @Autowired private ParticipantRepository participantRepository;
    @Autowired private AdminRepository adminRepository;
    @Autowired private EvenementRepository evenementRepository;
    @Autowired private InscriptionRepository inscriptionRepository;
    @Autowired private TestEntityManager entityManager;

    @Test
    void sauvegarderParticipant_puisRetrouverParEmail_insensibleCasse() {
        participantRepository.save(new Participant("lea", "hash", "Lea@Mail.FR", "Martin", "Léa", "curiosité", false, false));

        Optional<Personne> trouve = personneRepository.findByEmailIgnoreCase("lea@mail.fr");

        assertTrue(trouve.isPresent());
        assertInstanceOf(Participant.class, trouve.get());
        assertEquals("lea@mail.fr", trouve.get().getEmail());
    }

    @Test
    void retrouverParticipantParCodeDeConfirmation() {
        Participant p = new Participant("lea@mail.fr", "h", "lea@mail.fr", "Martin", "Léa", null, false, false);
        p.setTokenConfirmation("abc-123");
        p.setTokenExpiration(LocalDateTime.now().plusHours(24));
        participantRepository.saveAndFlush(p);

        assertTrue(participantRepository.findByTokenConfirmation("abc-123").isPresent());
        assertTrue(participantRepository.findByTokenConfirmation("autre").isEmpty());
    }

    @Test
    void emailEnDouble_leveDataIntegrityViolation() {
        participantRepository.saveAndFlush(new Participant("a", "h", "x@mail.fr", "A", "A", null, false, false));

        assertThrows(DataIntegrityViolationException.class,
                () -> adminRepository.saveAndFlush(new Admin("b", "h", "x@mail.fr")));
    }

    @Test
    void inscription_lieeAuParticipantEtALEvenement() {
        Participant p = participantRepository.save(new Participant("p", "h", "p@mail.fr", "P", "P", null, false, false));
        Evenement e = evenementRepository.save(new Evenement(null, "JPO", "desc",
                LocalDateTime.now(), LocalDateTime.now().plusHours(4), "IUT", 2));
        inscriptionRepository.saveAndFlush(new Inscription(p, e, LocalDateTime.now()));
        entityManager.clear();

        Evenement relu = evenementRepository.findById(e.getId()).orElseThrow();

        assertEquals(1, relu.nombreInscrits());
        assertEquals(1, relu.placesRestantes());
        assertFalse(relu.estComplet());
    }
}

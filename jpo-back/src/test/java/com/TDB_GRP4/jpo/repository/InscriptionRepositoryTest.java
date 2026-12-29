package com.TDB_GRP4.jpo.repository;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.time.LocalDateTime;
import java.util.List;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.boot.jpa.test.autoconfigure.TestEntityManager;

import com.TDB_GRP4.jpo.modele.Evenement;
import com.TDB_GRP4.jpo.modele.Inscription;
import com.TDB_GRP4.jpo.modele.Participant;
import com.TDB_GRP4.jpo.modele.TypeEvenement;

import jakarta.persistence.PersistenceException;

@DataJpaTest
class InscriptionRepositoryTest {

    private static final LocalDateTime J = LocalDateTime.now().plusDays(1).withHour(0).withMinute(0).withSecond(0).withNano(0);

    @Autowired private TestEntityManager entityManager;
    @Autowired private InscriptionRepository inscriptionRepository;
    @Autowired private EvenementRepository evenementRepository;
    @Autowired private ParticipantRepository participantRepository;

    private Participant lea;
    private Participant tom;

    @BeforeEach
    void creerParticipants() {
        lea = entityManager.persist(new Participant("lea@mail.fr", "h", "lea@mail.fr", "Martin", "Léa", null, false, true));
        tom = entityManager.persist(new Participant("tom@mail.fr", "h", "tom@mail.fr", "Durand", "Tom", null, false, true));
    }

    private Evenement atelier(String titre, int heure) {
        return entityManager.persist(new Evenement(titre, "desc", TypeEvenement.ATELIER,
                J.withHour(heure), J.withHour(heure + 1), "Salle 101", 12));
    }

    @Test
    void inscription_doublonParticipantEvenement_refuseParLaBase() {
        Evenement a = atelier("A", 10);
        entityManager.persistAndFlush(new Inscription(lea, a, LocalDateTime.now()));

        assertThrows(PersistenceException.class,
                () -> entityManager.persistAndFlush(new Inscription(lea, a, LocalDateTime.now())));
    }

    @Test
    void existsByParticipantIdAndEvenementId_vraiSeulementPourLeBonCouple() {
        Evenement a = atelier("A", 10);
        Evenement b = atelier("B", 14);
        entityManager.persistAndFlush(new Inscription(lea, a, LocalDateTime.now()));

        assertTrue(inscriptionRepository.existsByParticipantIdAndEvenementId(lea.getId(), a.getId()));
        assertFalse(inscriptionRepository.existsByParticipantIdAndEvenementId(lea.getId(), b.getId()));
        assertFalse(inscriptionRepository.existsByParticipantIdAndEvenementId(tom.getId(), a.getId()));
        assertTrue(inscriptionRepository.findByParticipantIdAndEvenementId(lea.getId(), a.getId()).isPresent());
    }

    @Test
    void findByParticipantIdOrderByEvenementDateDebutAsc_trieParDebut() {
        Evenement apresMidi = atelier("Après-midi", 14);
        Evenement matin = atelier("Matin", 10);
        entityManager.persist(new Inscription(lea, apresMidi, LocalDateTime.now()));
        entityManager.persist(new Inscription(lea, matin, LocalDateTime.now()));
        entityManager.persistAndFlush(new Inscription(tom, matin, LocalDateTime.now()));

        List<Inscription> liste = inscriptionRepository.findByParticipantIdOrderByEvenementDateDebutAsc(lea.getId());

        assertEquals(2, liste.size());
        assertEquals("Matin", liste.get(0).getEvenement().getTitre());
        assertEquals("Après-midi", liste.get(1).getEvenement().getTitre());
    }

    @Test
    void verrouillerParId_renvoieLAtelier() {
        Evenement a = atelier("A", 10);
        entityManager.flush();

        assertEquals("A", evenementRepository.verrouillerParId(a.getId()).orElseThrow().getTitre());
        assertTrue(evenementRepository.verrouillerParId(999999L).isEmpty());
    }

    @Test
    void verrouillerParEmail_trouveLeParticipant() {
        entityManager.flush();

        assertEquals(lea.getId(), participantRepository.verrouillerParEmail("lea@mail.fr").orElseThrow().getId());
    }
}

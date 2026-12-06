package com.TDB_GRP4.jpo.repository;

import static org.junit.jupiter.api.Assertions.assertEquals;

import java.time.LocalDateTime;
import java.util.List;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.boot.jpa.test.autoconfigure.TestEntityManager;

import com.TDB_GRP4.jpo.modele.Evenement;
import com.TDB_GRP4.jpo.modele.Inscription;
import com.TDB_GRP4.jpo.modele.Participant;
import com.TDB_GRP4.jpo.modele.TypeEvenement;

@DataJpaTest
class EvenementRepositoryTest {

    private static final LocalDateTime JPO = LocalDateTime.of(2027, 1, 30, 0, 0);

    @Autowired private TestEntityManager entityManager;
    @Autowired private EvenementRepository evenementRepository;
    @Autowired private InscriptionRepository inscriptionRepository;

    private Evenement atelier(String titre, TypeEvenement type, int heure) {
        return entityManager.persist(new Evenement(titre, "desc", type,
                JPO.withHour(heure), JPO.withHour(heure + 1), "Salle 101", 12));
    }

    private Participant participant(String email) {
        return entityManager.persist(new Participant(email, "h", email, "Nom", "Prenom", null, false, true));
    }

    @Test
    void type_estPersisteEnTexte() {
        Long id = atelier("Démo robot", TypeEvenement.DEMO, 10).getId();
        entityManager.flush();
        entityManager.clear();

        assertEquals(TypeEvenement.DEMO, entityManager.find(Evenement.class, id).getType());
    }

    @Test
    void countByEvenementId_compteLesInscriptionsDeLatelier() {
        Evenement a = atelier("A", TypeEvenement.ATELIER, 10);
        Evenement b = atelier("B", TypeEvenement.ATELIER, 14);
        entityManager.persist(new Inscription(participant("lea@mail.fr"), a, LocalDateTime.now()));
        entityManager.persist(new Inscription(participant("tom@mail.fr"), a, LocalDateTime.now()));
        entityManager.persist(new Inscription(participant("zoe@mail.fr"), b, LocalDateTime.now()));
        entityManager.flush();

        assertEquals(2, inscriptionRepository.countByEvenementId(a.getId()));
        assertEquals(2, inscriptionRepository.findByEvenementId(a.getId()).size());
    }

    @Test
    void findAllByOrderByDateDebutAsc_trieParDateDeDebut() {
        atelier("Après-midi", TypeEvenement.VISITE, 14);
        atelier("Matin", TypeEvenement.ACCUEIL, 10);
        entityManager.flush();

        List<Evenement> liste = evenementRepository.findAllByOrderByDateDebutAsc();

        assertEquals("Matin", liste.get(0).getTitre());
        assertEquals("Après-midi", liste.get(1).getTitre());
    }
}

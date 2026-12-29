package com.TDB_GRP4.jpo.repository;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;

import java.time.LocalDateTime;
import java.util.List;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.boot.jpa.test.autoconfigure.TestEntityManager;

import com.TDB_GRP4.jpo.modele.Evenement;
import com.TDB_GRP4.jpo.modele.Participant;
import com.TDB_GRP4.jpo.modele.Retour;
import com.TDB_GRP4.jpo.modele.TypeEvenement;

import jakarta.persistence.PersistenceException;

@DataJpaTest
class RetourRepositoryTest {

    private static final LocalDateTime JPO = LocalDateTime.of(2027, 1, 30, 0, 0);

    @Autowired private TestEntityManager entityManager;
    @Autowired private RetourRepository retourRepository;

    private Evenement atelier(String titre, int heure) {
        return entityManager.persist(new Evenement(titre, "desc", TypeEvenement.ATELIER,
                JPO.withHour(heure), JPO.withHour(heure + 1), "Salle 101", 12));
    }

    private Participant participant(String email) {
        return entityManager.persist(new Participant(email, "h", email, "Nom", "Prenom", null, false, true));
    }

    @Test
    void codePresence_genereALaCreation() {
        Evenement a = atelier("A", 10);
        Evenement b = atelier("B", 14);
        entityManager.flush();

        assertNotNull(a.getCodePresence());
        assertEquals(22, a.getCodePresence().length());
        assertNotEquals(a.getCodePresence(), b.getCodePresence());
    }

    @Test
    void regenererCodePresence_changeLeCode() {
        Evenement a = atelier("A", 10);
        String ancien = a.getCodePresence();

        a.regenererCodePresence();

        assertNotEquals(ancien, a.getCodePresence());
        assertEquals(22, a.getCodePresence().length());
    }

    @Test
    void avis_unSeulParParticipantEtAtelier() {
        Evenement a = atelier("A", 10);
        Participant lea = participant("lea@mail.fr");
        entityManager.persist(new Retour(lea, a, "Bien", LocalDateTime.now()));
        entityManager.flush();

        assertThrows(PersistenceException.class, () -> {
            entityManager.persist(new Retour(lea, a, "Encore", LocalDateTime.now()));
            entityManager.flush();
        });
    }

    @Test
    void findByEvenementIdOrderByDateAsc_neRenvoieQueLesAvisDeLAtelier() {
        Evenement a = atelier("A", 10);
        Evenement b = atelier("B", 14);
        Participant lea = participant("lea@mail.fr");
        Participant tom = participant("tom@mail.fr");
        entityManager.persist(new Retour(tom, a, "Second", JPO.withHour(12)));
        entityManager.persist(new Retour(lea, a, "Premier", JPO.withHour(11)));
        entityManager.persist(new Retour(lea, b, "Autre atelier", JPO.withHour(15)));
        entityManager.flush();

        List<Retour> avis = retourRepository.findByEvenementIdOrderByDateAsc(a.getId());

        assertEquals(2, avis.size());
        assertEquals("Premier", avis.get(0).getContenu());
        assertEquals("Second", avis.get(1).getContenu());
    }
}

package com.TDB_GRP4.jpo.controller;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import com.TDB_GRP4.jpo.modele.Evenement;
import com.TDB_GRP4.jpo.modele.Participant;
import com.TDB_GRP4.jpo.modele.TypeEvenement;
import com.TDB_GRP4.jpo.repository.EvenementRepository;
import com.TDB_GRP4.jpo.repository.InscriptionRepository;
import com.TDB_GRP4.jpo.repository.ParticipantRepository;
import com.TDB_GRP4.jpo.service.JwtService;

/**
 * Inscriptions lancées en même temps : sans @Transactional sur la classe, chaque requête
 * a sa propre transaction et les verrous en base jouent vraiment leur rôle.
 */
@SpringBootTest
@AutoConfigureMockMvc
class ChoixAtelierConcurrenceTest {

    private static final LocalDateTime J = LocalDateTime.now().plusDays(1).withHour(0).withMinute(0).withSecond(0).withNano(0);

    @Autowired private MockMvc mockMvc;
    @Autowired private JwtService jwtService;
    @Autowired private ParticipantRepository participantRepository;
    @Autowired private EvenementRepository evenementRepository;
    @Autowired private InscriptionRepository inscriptionRepository;
    @MockitoBean private JavaMailSender mailSender;

    private final List<Long> ateliers = new ArrayList<>();
    private final List<Long> participants = new ArrayList<>();

    @AfterEach
    void nettoyer() {
        for (Long id : ateliers) {
            inscriptionRepository.deleteAll(inscriptionRepository.findByEvenementId(id));
            evenementRepository.deleteById(id);
        }
        participantRepository.deleteAllById(participants);
    }

    private Participant participant(String email) {
        Participant p = participantRepository.save(new Participant(email, "h", email, "Nom", "Prenom", null, false, true));
        participants.add(p.getId());
        return p;
    }

    private Evenement atelier(String titre, LocalDateTime debut, LocalDateTime fin, Integer capacite) {
        Evenement e = evenementRepository.save(new Evenement(titre, "desc", TypeEvenement.ATELIER, debut, fin, "Salle", capacite));
        ateliers.add(e.getId());
        return e;
    }

    /** Lance toutes les requêtes au même instant et renvoie les réponses. */
    private List<MockHttpServletResponse> enParallele(List<Callable<MockHttpServletResponse>> requetes) throws Exception {
        ExecutorService pool = Executors.newFixedThreadPool(requetes.size());
        CountDownLatch depart = new CountDownLatch(1);
        try {
            List<Future<MockHttpServletResponse>> futures = new ArrayList<>();
            for (Callable<MockHttpServletResponse> requete : requetes) {
                futures.add(pool.submit(() -> {
                    depart.await();
                    return requete.call();
                }));
            }
            depart.countDown();
            List<MockHttpServletResponse> reponses = new ArrayList<>();
            for (Future<MockHttpServletResponse> f : futures) {
                reponses.add(f.get(30, TimeUnit.SECONDS));
            }
            return reponses;
        } finally {
            pool.shutdownNow();
        }
    }

    private Callable<MockHttpServletResponse> desinscription(String email, Long atelierId) {
        String token = jwtService.genererToken(email, "PARTICIPANT");
        return () -> mockMvc.perform(delete("/api/participant/evenements/" + atelierId + "/inscription")
                .header("Authorization", "Bearer " + token)).andReturn().getResponse();
    }

    private Callable<MockHttpServletResponse> inscription(String email, Long atelierId) {
        String token = jwtService.genererToken(email, "PARTICIPANT");
        return () -> mockMvc.perform(post("/api/participant/evenements/" + atelierId + "/inscription")
                .header("Authorization", "Bearer " + token)).andReturn().getResponse();
    }

    private static long avecStatut(List<MockHttpServletResponse> reponses, int statut) {
        return reponses.stream().filter(r -> r.getStatus() == statut).count();
    }

    private static long avecMessage(List<MockHttpServletResponse> reponses, String message) throws Exception {
        long n = 0;
        for (MockHttpServletResponse r : reponses) {
            if (r.getContentAsString(java.nio.charset.StandardCharsets.UTF_8).contains(message)) {
                n++;
            }
        }
        return n;
    }

    @Test
    void inscription_enParallele_respecteLaCapacite() throws Exception {
        Evenement atelier = atelier("Atelier VR", J.withHour(10), J.withHour(11), 3);
        List<Callable<MockHttpServletResponse>> requetes = new ArrayList<>();
        for (int i = 0; i < 8; i++) {
            String email = "conc" + i + "@mail.fr";
            participant(email);
            requetes.add(inscription(email, atelier.getId()));
        }

        List<MockHttpServletResponse> reponses = enParallele(requetes);

        assertEquals(3, avecStatut(reponses, 201));
        assertEquals(5, avecStatut(reponses, 409));
        assertEquals(5, avecMessage(reponses, "Cet atelier est complet"));
        assertEquals(3, inscriptionRepository.countByEvenementId(atelier.getId()));
    }

    @Test
    void inscription_memeAtelierEnParallele_uneSeuleInscription() throws Exception {
        Evenement atelier = atelier("Atelier VR", J.withHour(10), J.withHour(11), 12);
        participant("double-clic@mail.fr");
        List<Callable<MockHttpServletResponse>> requetes = new ArrayList<>();
        for (int i = 0; i < 5; i++) {
            requetes.add(inscription("double-clic@mail.fr", atelier.getId()));
        }

        List<MockHttpServletResponse> reponses = enParallele(requetes);

        assertEquals(1, avecStatut(reponses, 201));
        assertEquals(4, avecStatut(reponses, 409));
        assertEquals(4, avecMessage(reponses, "Vous êtes déjà inscrit à cet atelier"));
        assertEquals(1, inscriptionRepository.countByEvenementId(atelier.getId()));
    }

    @Test
    void desinscription_doubleClic_204Puis404SansErreur500() throws Exception {
        Evenement atelier = atelier("Atelier VR", J.withHour(10), J.withHour(11), 12);
        participant("indecise@mail.fr");
        enParallele(List.of(inscription("indecise@mail.fr", atelier.getId())));

        List<MockHttpServletResponse> reponses = enParallele(List.of(
                desinscription("indecise@mail.fr", atelier.getId()),
                desinscription("indecise@mail.fr", atelier.getId())));

        assertEquals(1, avecStatut(reponses, 204));
        assertEquals(1, avecStatut(reponses, 404));
        assertEquals(0, inscriptionRepository.countByEvenementId(atelier.getId()));
    }

    @Test
    void inscription_emailDuTokenEnMajuscules_trouveLeParticipant() throws Exception {
        Evenement atelier = atelier("Atelier VR", J.withHour(10), J.withHour(11), 12);
        participant("casse@mail.fr");

        List<MockHttpServletResponse> reponses = enParallele(List.of(inscription("Casse@Mail.FR", atelier.getId())));

        assertEquals(201, reponses.get(0).getStatus());
    }

    @Test
    void inscription_ateliersQuiSeChevauchentEnParallele_uneSeule() throws Exception {
        Evenement visite = atelier("Visite", J.withHour(10), J.withHour(11), 12);
        Evenement vr = atelier("Atelier VR", J.withHour(10).withMinute(30), J.withHour(11).withMinute(30), 12);
        participant("pressee@mail.fr");

        List<MockHttpServletResponse> reponses = enParallele(List.of(
                inscription("pressee@mail.fr", visite.getId()),
                inscription("pressee@mail.fr", vr.getId())));

        assertEquals(1, avecStatut(reponses, 201));
        assertEquals(1, avecStatut(reponses, 409));
        assertEquals(1, avecMessage(reponses, "a lieu en même temps que"));
    }
}

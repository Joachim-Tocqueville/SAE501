package com.TDB_GRP4.jpo.controller;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.Mockito.doAnswer;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.Callable;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.data.jpa.repository.support.JpaRepositoryFactory;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.context.bean.override.mockito.MockitoSpyBean;
import org.springframework.test.web.servlet.MockMvc;

import com.TDB_GRP4.jpo.modele.Evenement;
import com.TDB_GRP4.jpo.modele.Inscription;
import com.TDB_GRP4.jpo.modele.Participant;
import com.TDB_GRP4.jpo.modele.TypeEvenement;
import com.TDB_GRP4.jpo.repository.EvenementRepository;
import com.TDB_GRP4.jpo.repository.InscriptionRepository;
import com.TDB_GRP4.jpo.repository.ParticipantRepository;
import com.TDB_GRP4.jpo.repository.RetourRepository;

import jakarta.persistence.EntityManager;

/**
 * Double appui sur "Envoyer l'avis" : deux requêtes simultanées alors qu'aucun avis n'existe encore.
 * Non @Transactional pour que chaque requête soit vraiment validée (commit) en base.
 */
@SpringBootTest
@AutoConfigureMockMvc
class AvisConcurrenceTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private PasswordEncoder passwordEncoder;
    @Autowired private ParticipantRepository participantRepository;
    @Autowired private EvenementRepository evenementRepository;
    @Autowired private InscriptionRepository inscriptionRepository;
    @Autowired private EntityManager entityManager;
    @MockitoSpyBean private RetourRepository retourRepository;
    @MockitoBean private JavaMailSender mailSender;

    private Participant lea;
    private Evenement atelier;

    @AfterEach
    void nettoyer() {
        if (atelier != null) {
            retourRepository.deleteAll(retourRepository.findByEvenementIdOrderByDateAsc(atelier.getId()));
            inscriptionRepository.deleteAll(inscriptionRepository.findByEvenementId(atelier.getId()));
            evenementRepository.deleteById(atelier.getId());
        }
        if (lea != null) {
            participantRepository.deleteById(lea.getId());
        }
    }

    @Test
    void avis_deuxEnvoisSimultanes_200EtUnSeulAvis() throws Exception {
        lea = participantRepository.save(new Participant("lea-avis-double@mail.fr", passwordEncoder.encode("motdepasse"),
                "lea-avis-double@mail.fr", "Martin", "Léa", null, false, true));
        atelier = evenementRepository.save(new Evenement("Atelier robot", "desc", TypeEvenement.ATELIER,
                LocalDateTime.now().minusHours(1), LocalDateTime.now().plusHours(1), "Salle 101", 12));
        Inscription inscription = new Inscription(lea, atelier, LocalDateTime.now());
        inscription.setPresent(true);
        inscriptionRepository.save(inscription);

        String json = mockMvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"lea-avis-double@mail.fr\",\"password\":\"motdepasse\"}"))
                .andReturn().getResponse().getContentAsString();
        String token = "Bearer " + json.replaceAll(".*\"token\"\\s*:\\s*\"([^\"]+)\".*", "$1");

        // Ralentit la recherche de l'avis existant : sans protection, les deux requêtes ne trouvent rien et insèrent.
        RetourRepository vrai = new JpaRepositoryFactory(entityManager).getRepository(RetourRepository.class);
        doAnswer(inv -> {
            Thread.sleep(300);
            return vrai.findByParticipantIdAndEvenementId(inv.getArgument(0), inv.getArgument(1));
        }).when(retourRepository).findByParticipantIdAndEvenementId(anyLong(), anyLong());

        Callable<Integer> envoi = () -> mockMvc.perform(put("/api/participant/evenements/" + atelier.getId() + "/avis")
                        .header("Authorization", token).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"contenu\":\"Très bien\"}"))
                .andReturn().getResponse().getStatus();
        ExecutorService pool = Executors.newFixedThreadPool(2);
        List<Future<Integer>> resultats = new ArrayList<>();
        resultats.add(pool.submit(envoi));
        resultats.add(pool.submit(envoi));
        pool.shutdown();

        assertEquals(200, resultats.get(0).get());
        assertEquals(200, resultats.get(1).get());
        assertEquals(1, retourRepository.findByEvenementIdOrderByDateAsc(atelier.getId()).size());
    }
}

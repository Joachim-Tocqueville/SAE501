package com.TDB_GRP4.jpo.controller;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doAnswer;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import com.TDB_GRP4.jpo.modele.Admin;
import com.TDB_GRP4.jpo.modele.Evenement;
import com.TDB_GRP4.jpo.modele.Inscription;
import com.TDB_GRP4.jpo.modele.Participant;
import com.TDB_GRP4.jpo.modele.Ressource;
import com.TDB_GRP4.jpo.modele.TypeEvenement;
import com.TDB_GRP4.jpo.repository.AdminRepository;
import com.TDB_GRP4.jpo.repository.EvenementRepository;
import com.TDB_GRP4.jpo.repository.InscriptionRepository;
import com.TDB_GRP4.jpo.repository.ParticipantRepository;

/**
 * Sans @Transactional sur la classe : la suppression est vraiment commitée,
 * comme en production (ordre des suppressions vis-à-vis des clés étrangères).
 */
@SpringBootTest
@AutoConfigureMockMvc
class EvenementSuppressionCommitTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private PasswordEncoder passwordEncoder;
    @Autowired private ParticipantRepository participantRepository;
    @Autowired private AdminRepository adminRepository;
    @Autowired private EvenementRepository evenementRepository;
    @Autowired private InscriptionRepository inscriptionRepository;
    @MockitoBean private JavaMailSender mailSender;

    private final List<Long> aNettoyer = new ArrayList<>();
    private Admin admin;

    @AfterEach
    void nettoyer() {
        participantRepository.deleteAllById(aNettoyer);
        if (admin != null) {
            adminRepository.delete(admin);
        }
    }

    @Test
    void supprimer_commit_effaceEnBaseAvantDEnvoyerLesMails() throws Exception {
        Participant lea = participantRepository.save(new Participant("lea-commit@mail.fr",
                passwordEncoder.encode("motdepasse"), "lea-commit@mail.fr", "Martin", "Léa", null, false, true));
        aNettoyer.add(lea.getId());
        admin = adminRepository.save(new Admin("boss-commit", passwordEncoder.encode("motdepasse"), "boss-commit@mail.fr"));
        Evenement e = new Evenement("Atelier VR", "Casques", TypeEvenement.ATELIER,
                LocalDateTime.of(2027, 1, 30, 10, 0), LocalDateTime.of(2027, 1, 30, 11, 0), "Salle 101", 12);
        e.ajouterRessource(new Ressource(null, "Programme", "pdf", "http://exemple.fr/programme.pdf"));
        Long id = evenementRepository.save(e).getId();
        inscriptionRepository.save(new Inscription(lea, evenementRepository.findById(id).orElseThrow(), LocalDateTime.now()));

        // Au moment où le mail part, la transaction de suppression doit déjà être commitée.
        List<Boolean> transactionOuverteAuMoment = new ArrayList<>();
        doAnswer(inv -> {
            transactionOuverteAuMoment.add(TransactionSynchronizationManager.isActualTransactionActive());
            return null;
        }).when(mailSender).send(any(SimpleMailMessage.class));

        String json = mockMvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"boss-commit@mail.fr\",\"password\":\"motdepasse\"}"))
                .andReturn().getResponse().getContentAsString();
        String token = json.replaceAll(".*\"token\"\\s*:\\s*\"([^\"]+)\".*", "$1");

        mockMvc.perform(delete("/api/admin/evenements/" + id).header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.inscritsPrevenus").value(1));

        assertFalse(evenementRepository.existsById(id));
        assertEquals(0, inscriptionRepository.countByEvenementId(id));
        assertEquals(List.of(false), transactionOuverteAuMoment);
    }
}

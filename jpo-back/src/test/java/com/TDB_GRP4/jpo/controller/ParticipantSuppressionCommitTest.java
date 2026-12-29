package com.TDB_GRP4.jpo.controller;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.LocalDateTime;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.support.TransactionTemplate;

import com.TDB_GRP4.jpo.modele.Evenement;
import com.TDB_GRP4.jpo.modele.Inscription;
import com.TDB_GRP4.jpo.modele.OptionReponse;
import com.TDB_GRP4.jpo.modele.Participant;
import com.TDB_GRP4.jpo.modele.Question;
import com.TDB_GRP4.jpo.modele.Quiz;
import com.TDB_GRP4.jpo.modele.ReponseParticipant;
import com.TDB_GRP4.jpo.modele.TypeEvenement;
import com.TDB_GRP4.jpo.repository.EvenementRepository;
import com.TDB_GRP4.jpo.repository.ParticipantRepository;
import com.TDB_GRP4.jpo.service.JwtService;

import jakarta.persistence.EntityManager;

/**
 * Sans @Transactional sur la classe : la suppression est vraiment commitée, comme en production,
 * ce qui vérifie l'ordre des suppressions vis-à-vis des clés étrangères.
 */
@SpringBootTest
@AutoConfigureMockMvc
class ParticipantSuppressionCommitTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private JwtService jwtService;
    @Autowired private ParticipantRepository participantRepository;
    @Autowired private EvenementRepository evenementRepository;
    @Autowired private EntityManager entityManager;
    @Autowired private TransactionTemplate transactionTemplate;
    @MockitoBean private JavaMailSender mailSender;

    private Long participantId;
    private Long atelierId;
    private Long quizId;

    @AfterEach
    void nettoyer() {
        transactionTemplate.executeWithoutResult(s -> {
            if (participantId != null && participantRepository.existsById(participantId)) {
                entityManager.createQuery("delete from ReponseParticipant r where r.participant.id = :id").setParameter("id", participantId).executeUpdate();
                entityManager.createQuery("delete from Retour r where r.participant.id = :id").setParameter("id", participantId).executeUpdate();
                entityManager.createQuery("delete from Inscription i where i.participant.id = :id").setParameter("id", participantId).executeUpdate();
                participantRepository.deleteById(participantId);
            }
            if (quizId != null) {
                entityManager.remove(entityManager.find(Quiz.class, quizId));
            }
        });
        if (atelierId != null) {
            evenementRepository.deleteById(atelierId);
        }
    }

    @Test
    void supprimer_commit_effaceToutSousLesClesEtrangeres() throws Exception {
        transactionTemplate.executeWithoutResult(s -> {
            Participant lea = participantRepository.save(new Participant("lea-commit@mail.fr", "h",
                    "lea-commit@mail.fr", "Martin", "Léa", null, false, true));
            participantId = lea.getId();
            Evenement atelier = evenementRepository.save(new Evenement("Atelier VR", "d", TypeEvenement.ATELIER,
                    LocalDateTime.now().plusDays(1), LocalDateTime.now().plusDays(1).plusHours(1), "Salle", 10));
            atelierId = atelier.getId();
            entityManager.persist(new Inscription(lea, atelier, LocalDateTime.now()));
            entityManager.persist(lea.envoyerRetour("general", "Super"));
            Quiz quiz = new Quiz(null, "Quiz");
            Question question = new Question(null, "?", 1);
            OptionReponse option = new OptionReponse(null, "6", true);
            question.ajouterOption(option);
            quiz.ajouterQuestion(question);
            entityManager.persist(quiz);
            quizId = quiz.getId();
            ReponseParticipant reponse = new ReponseParticipant(null, LocalDateTime.now());
            reponse.setParticipant(lea);
            reponse.setOption(option);
            entityManager.persist(reponse);
        });
        String token = jwtService.genererToken("boss-commit@mail.fr", "ADMIN");

        mockMvc.perform(post("/api/admin/participants/suppression").header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"ids\":[" + participantId + "]}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.supprimes").value(1));

        assertFalse(participantRepository.existsById(participantId));
        for (String entite : new String[] {"Inscription", "Retour", "ReponseParticipant"}) {
            long reste = entityManager.createQuery("select count(x) from " + entite + " x where x.participant.id = :id", Long.class)
                    .setParameter("id", participantId).getSingleResult();
            assertEquals(0, reste, entite);
        }
    }
}

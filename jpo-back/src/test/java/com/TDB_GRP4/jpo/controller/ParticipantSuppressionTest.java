package com.TDB_GRP4.jpo.controller;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.LocalDateTime;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.transaction.annotation.Transactional;

import com.TDB_GRP4.jpo.modele.Admin;
import com.TDB_GRP4.jpo.modele.Evenement;
import com.TDB_GRP4.jpo.modele.Inscription;
import com.TDB_GRP4.jpo.modele.OptionReponse;
import com.TDB_GRP4.jpo.modele.Participant;
import com.TDB_GRP4.jpo.modele.Question;
import com.TDB_GRP4.jpo.modele.Quiz;
import com.TDB_GRP4.jpo.modele.ReponseParticipant;
import com.TDB_GRP4.jpo.modele.TypeEvenement;
import com.TDB_GRP4.jpo.repository.AdminRepository;
import com.TDB_GRP4.jpo.repository.EvenementRepository;
import com.TDB_GRP4.jpo.repository.InscriptionRepository;
import com.TDB_GRP4.jpo.repository.ParticipantRepository;
import com.TDB_GRP4.jpo.repository.PersonneRepository;

import jakarta.persistence.EntityManager;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class ParticipantSuppressionTest {

    private static final LocalDateTime J = LocalDateTime.now().plusDays(1).withHour(0).withMinute(0).withSecond(0).withNano(0);
    private static final String URL = "/api/admin/participants";

    @Autowired private MockMvc mockMvc;
    @Autowired private PasswordEncoder passwordEncoder;
    @Autowired private ParticipantRepository participantRepository;
    @Autowired private PersonneRepository personneRepository;
    @Autowired private AdminRepository adminRepository;
    @Autowired private EvenementRepository evenementRepository;
    @Autowired private InscriptionRepository inscriptionRepository;
    @Autowired private EntityManager entityManager;
    @MockitoBean private JavaMailSender mailSender;

    private Participant lea;
    private Participant tom;
    private Participant zoe;
    private Admin admin;
    private Evenement atelier;

    @BeforeEach
    void creerDonnees() {
        lea = participant("lea@mail.fr", "Martin", "Léa");
        tom = participant("tom@mail.fr", "Durand", "Tom");
        zoe = participant("zoe@mail.fr", "Adam", "Zoé");
        admin = adminRepository.save(new Admin("boss", passwordEncoder.encode("motdepasse"), "boss@mail.fr"));

        // Léa : une inscription (atelier de capacité 1), un avis, une réponse au quiz
        atelier = evenementRepository.save(new Evenement("Atelier VR", "d", TypeEvenement.ATELIER,
                J.withHour(10), J.withHour(11), "Salle 101", 1));
        inscriptionRepository.save(new Inscription(lea, atelier, LocalDateTime.now()));
        entityManager.persist(lea.envoyerRetour("general", "Super JPO"));
        Quiz quiz = new Quiz(null, "Quiz JPO");
        Question question = new Question(null, "Combien de BUT ?", 1);
        OptionReponse option = new OptionReponse(null, "6", true);
        question.ajouterOption(option);
        quiz.ajouterQuestion(question);
        entityManager.persist(quiz);
        ReponseParticipant reponse = new ReponseParticipant(null, LocalDateTime.now());
        reponse.setParticipant(lea);
        reponse.setOption(option);
        entityManager.persist(reponse);
        // Tom a aussi un avis : il ne doit pas disparaître quand on supprime Léa
        entityManager.persist(tom.envoyerRetour("general", "Bien"));
        entityManager.flush();
    }

    private Participant participant(String email, String nom, String prenom) {
        return participantRepository.save(new Participant(email, passwordEncoder.encode("motdepasse"),
                email, nom, prenom, null, false, true));
    }

    private String bearer(String email) throws Exception {
        String json = mockMvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + email + "\",\"password\":\"motdepasse\"}"))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        return "Bearer " + json.replaceAll(".*\"token\"\\s*:\\s*\"([^\"]+)\".*", "$1");
    }

    private ResultActions supprimerUn(Long id) throws Exception {
        return mockMvc.perform(delete(URL + "/" + id).header("Authorization", bearer("boss@mail.fr")));
    }

    private ResultActions supprimerPlusieurs(String corps) throws Exception {
        return mockMvc.perform(post(URL + "/suppression").header("Authorization", bearer("boss@mail.fr"))
                .contentType(MediaType.APPLICATION_JSON).content(corps));
    }

    private long compter(String entite, Long participantId) {
        return entityManager.createQuery("select count(x) from " + entite + " x where x.participant.id = :id", Long.class)
                .setParameter("id", participantId).getSingleResult();
    }

    @Test
    void supprimerUn_effaceInscriptionsAvisEtReponses() throws Exception {
        supprimerUn(lea.getId()).andExpect(status().isNoContent());

        assertFalse(participantRepository.existsById(lea.getId()));
        assertTrue(personneRepository.findByEmailIgnoreCase("lea@mail.fr").isEmpty());
        assertEquals(0, compter("Inscription", lea.getId()));
        assertEquals(0, compter("Retour", lea.getId()));
        assertEquals(0, compter("ReponseParticipant", lea.getId()));
        assertTrue(participantRepository.existsById(tom.getId()));
        assertEquals(1, compter("Retour", tom.getId()));
    }

    @Test
    void supprimerUn_libereLaPlace() throws Exception {
        supprimerUn(lea.getId()).andExpect(status().isNoContent());

        mockMvc.perform(get("/api/admin/evenements/" + atelier.getId()).header("Authorization", bearer("boss@mail.fr")))
                .andExpect(jsonPath("$.nombreInscrits").value(0))
                .andExpect(jsonPath("$.placesRestantes").value(1));
    }

    @Test
    void supprimerUn_inexistant_404() throws Exception {
        supprimerUn(999999L)
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message").value("Participant introuvable"));
    }

    @Test
    void supprimerUn_idAdmin_404EtAdminIntact() throws Exception {
        supprimerUn(admin.getId()).andExpect(status().isNotFound());

        assertTrue(adminRepository.existsById(admin.getId()));
    }

    @Test
    void supprimerPlusieurs_200() throws Exception {
        supprimerPlusieurs("{\"ids\":[" + lea.getId() + "," + tom.getId() + "]}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.supprimes").value(2));

        assertFalse(participantRepository.existsById(lea.getId()));
        assertFalse(participantRepository.existsById(tom.getId()));
        assertTrue(participantRepository.existsById(zoe.getId()));
    }

    @Test
    void supprimerPlusieurs_ignoreInexistantsEtAdmins() throws Exception {
        supprimerPlusieurs("{\"ids\":[" + lea.getId() + ",999999," + admin.getId() + "]}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.supprimes").value(1));

        assertTrue(adminRepository.existsById(admin.getId()));
        bearer("boss@mail.fr");
    }

    @Test
    void supprimerPlusieurs_tous() throws Exception {
        supprimerPlusieurs("{\"ids\":[" + lea.getId() + "," + tom.getId() + "," + zoe.getId() + "]}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.supprimes").value(3));

        mockMvc.perform(get(URL).header("Authorization", bearer("boss@mail.fr")))
                .andExpect(jsonPath("$.length()").value(0));
        assertTrue(evenementRepository.existsById(atelier.getId()));
    }

    @Test
    void supprimerPlusieurs_listeVide_400() throws Exception {
        supprimerPlusieurs("{\"ids\":[]}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.erreurs.ids").value("La liste des participants à supprimer est vide"));
        supprimerPlusieurs("{}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.erreurs.ids").value("La liste des participants à supprimer est vide"));
    }

    @Test
    void supprimer_tokenParticipant_403() throws Exception {
        mockMvc.perform(delete(URL + "/" + tom.getId()).header("Authorization", bearer("lea@mail.fr")))
                .andExpect(status().isForbidden());
        mockMvc.perform(post(URL + "/suppression").header("Authorization", bearer("lea@mail.fr"))
                        .contentType(MediaType.APPLICATION_JSON).content("{\"ids\":[" + tom.getId() + "]}"))
                .andExpect(status().isForbidden());

        assertTrue(participantRepository.existsById(tom.getId()));
    }

    @Test
    void supprimer_ancienTokenDuParticipant_401() throws Exception {
        String tokenLea = bearer("lea@mail.fr");

        supprimerUn(lea.getId()).andExpect(status().isNoContent());

        mockMvc.perform(get("/api/participant/evenements").header("Authorization", tokenLea))
                .andExpect(status().isUnauthorized());
    }
}

package com.TDB_GRP4.jpo.controller;

import static org.hamcrest.Matchers.everyItem;
import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.not;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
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
import com.TDB_GRP4.jpo.modele.Participant;
import com.TDB_GRP4.jpo.modele.ScoreJeu;
import com.TDB_GRP4.jpo.repository.AdminRepository;
import com.TDB_GRP4.jpo.repository.ParticipantRepository;
import com.TDB_GRP4.jpo.repository.QuestionVraiFauxRepository;
import com.TDB_GRP4.jpo.repository.ReponseVraiFauxRepository;
import com.TDB_GRP4.jpo.repository.ScoreJeuRepository;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class MiniJeuxControllerTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private PasswordEncoder passwordEncoder;
    @Autowired private AdminRepository adminRepository;
    @Autowired private ParticipantRepository participantRepository;
    @Autowired private ReponseVraiFauxRepository reponseRepository;
    @Autowired private QuestionVraiFauxRepository questionRepository;
    @Autowired private ScoreJeuRepository scoreRepository;
    @MockitoBean private JavaMailSender mailSender;

    @BeforeEach
    void creerComptes() {
        adminRepository.save(new Admin("boss", passwordEncoder.encode("motdepasse"), "boss@mail.fr"));
        participantRepository.save(new Participant("lea@mail.fr", passwordEncoder.encode("motdepasse"),
                "lea@mail.fr", "Martin", "Léa", null, false, true));
    }

    private String bearer(String email) throws Exception {
        String json = mockMvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + email + "\",\"password\":\"motdepasse\"}"))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        return "Bearer " + json.replaceAll(".*\"token\"\\s*:\\s*\"([^\"]+)\".*", "$1");
    }

    private ResultActions repondre(String json) throws Exception {
        return mockMvc.perform(post("/api/quiz/reponses").contentType(MediaType.APPLICATION_JSON).content(json));
    }

    private ResultActions envoyerScore(String json) throws Exception {
        return mockMvc.perform(post("/api/jeu/scores").contentType(MediaType.APPLICATION_JSON).content(json));
    }

    /* ----- Vrai ou faux ----- */

    @Test
    void uneReponseEstEnregistreeSansCompte() throws Exception {
        repondre("{\"questionId\":\"parcoursup\",\"correcte\":true}").andExpect(status().isNoContent());
        assertEquals(1, reponseRepository.count());
    }

    @Test
    void unTokenExpireNEmpechePasDeRepondre() throws Exception {
        mockMvc.perform(post("/api/quiz/reponses").header("Authorization", "Bearer token.invalide.expire")
                        .contentType(MediaType.APPLICATION_JSON).content("{\"questionId\":\"maths\",\"correcte\":false}"))
                .andExpect(status().isNoContent());
    }

    @Test
    void uneReponseInvalideEstRefusee() throws Exception {
        repondre("{\"questionId\":\"\",\"correcte\":true}").andExpect(status().isBadRequest());
        repondre("{\"questionId\":\"<script>\",\"correcte\":true}").andExpect(status().isBadRequest());
        repondre("{\"questionId\":\"maths\"}").andExpect(status().isBadRequest());
        assertEquals(0, reponseRepository.count());
    }

    @Test
    void lesStatistiquesComptentLesBonnesReponsesParQuestion() throws Exception {
        repondre("{\"questionId\":\"maths\",\"correcte\":true}");
        repondre("{\"questionId\":\"maths\",\"correcte\":false}");
        repondre("{\"questionId\":\"maths\",\"correcte\":false}");
        repondre("{\"questionId\":\"parcoursup\",\"correcte\":true}");

        mockMvc.perform(get("/api/admin/quiz/statistiques").header("Authorization", bearer("boss@mail.fr")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize((int) questionRepository.count())))
                .andExpect(jsonPath("$[?(@.questionId == 'maths')].total").value(hasItem(3)))
                .andExpect(jsonPath("$[?(@.questionId == 'maths')].correctes").value(hasItem(1)))
                .andExpect(jsonPath("$[?(@.questionId == 'maths')].affirmation").value(hasItem("Il faut être fort en maths pour entrer en MMI.")))
                .andExpect(jsonPath("$[?(@.questionId == 'parcoursup')].total").value(hasItem(1)))
                .andExpect(jsonPath("$[?(@.questionId == 'anglais')].total").value(hasItem(0)));
    }

    @Test
    void lesStatistiquesSontReserveesAuxAdmins() throws Exception {
        mockMvc.perform(get("/api/admin/quiz/statistiques")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/admin/quiz/statistiques").header("Authorization", bearer("lea@mail.fr")))
                .andExpect(status().isForbidden());
    }

    @Test
    void uneReponseAUneQuestionInconnueEstRefusee() throws Exception {
        repondre("{\"questionId\":\"n-existe-pas\",\"correcte\":true}").andExpect(status().isNotFound());
        assertEquals(0, reponseRepository.count());
    }

    /* ----- Questions du Vrai ou faux ----- */

    private String admin() throws Exception {
        return bearer("boss@mail.fr");
    }

    private static final String NOUVELLE = "{\"affirmation\":\"  L’IUT a une cafétéria.  \",\"reponse\":true,"
            + "\"explication\":\"Oui, au rez-de-chaussée.\"}";

    @Test
    void lesQuestionsDeDepartSontEnBase() throws Exception {
        assertTrue(questionRepository.existsByCode("parcoursup"));
        mockMvc.perform(get("/api/quiz/questions"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.code == 'parcoursup')].reponse").value(hasItem(false)))
                .andExpect(jsonPath("$[*].active").value(everyItem(org.hamcrest.Matchers.is(true))));
    }

    @Test
    void ladminAjouteUneQuestionAvecUnCodeGenere() throws Exception {
        mockMvc.perform(post("/api/admin/quiz/questions").header("Authorization", admin())
                        .contentType(MediaType.APPLICATION_JSON).content(NOUVELLE))
                .andExpect(status().isCreated())
                .andExpect(header().exists("Location"))
                .andExpect(jsonPath("$.code").value("l-iut-a-une-cafeteria"))
                .andExpect(jsonPath("$.affirmation").value("L’IUT a une cafétéria."))
                .andExpect(jsonPath("$.reponse").value(true))
                .andExpect(jsonPath("$.active").value(true));
        // même affirmation : le code reçoit un suffixe
        mockMvc.perform(post("/api/admin/quiz/questions").header("Authorization", admin())
                        .contentType(MediaType.APPLICATION_JSON).content(NOUVELLE))
                .andExpect(jsonPath("$.code").value("l-iut-a-une-cafeteria-2"));
        // et les visiteurs peuvent y répondre tout de suite
        repondre("{\"questionId\":\"l-iut-a-une-cafeteria\",\"correcte\":true}").andExpect(status().isNoContent());
    }

    @Test
    void ladminModifieUneQuestionSansChangerSonCode() throws Exception {
        Long id = questionRepository.findAllByOrderByIdAsc().stream()
                .filter(q -> q.getCode().equals("maths")).findFirst().orElseThrow().getId();
        mockMvc.perform(put("/api/admin/quiz/questions/" + id).header("Authorization", admin())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"affirmation\":\"Les maths sont indispensables en MMI.\",\"reponse\":false,"
                                + "\"explication\":\"Nouvelle explication.\",\"active\":false}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value("maths"))
                .andExpect(jsonPath("$.affirmation").value("Les maths sont indispensables en MMI."))
                .andExpect(jsonPath("$.explication").value("Nouvelle explication."))
                .andExpect(jsonPath("$.active").value(false));
        // une question masquée n'est plus proposée aux visiteurs
        mockMvc.perform(get("/api/quiz/questions"))
                .andExpect(jsonPath("$[*].code").value(not(hasItem("maths"))));
        mockMvc.perform(get("/api/admin/quiz/questions").header("Authorization", admin()))
                .andExpect(jsonPath("$[*].code").value(hasItem("maths")));
    }

    @Test
    void ladminSupprimeUneQuestionEtSesReponses() throws Exception {
        repondre("{\"questionId\":\"quebec\",\"correcte\":true}");
        repondre("{\"questionId\":\"anglais\",\"correcte\":true}");
        Long id = questionRepository.findAllByOrderByIdAsc().stream()
                .filter(q -> q.getCode().equals("quebec")).findFirst().orElseThrow().getId();
        mockMvc.perform(delete("/api/admin/quiz/questions/" + id).header("Authorization", admin()))
                .andExpect(status().isNoContent());
        assertFalse(questionRepository.existsByCode("quebec"));
        assertEquals(1, reponseRepository.count());
        mockMvc.perform(delete("/api/admin/quiz/questions/" + id).header("Authorization", admin()))
                .andExpect(status().isNotFound());
    }

    @Test
    void uneQuestionInvalideEstRefusee() throws Exception {
        mockMvc.perform(post("/api/admin/quiz/questions").header("Authorization", admin())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"affirmation\":\" \",\"explication\":\"\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.erreurs.affirmation").exists())
                .andExpect(jsonPath("$.erreurs.reponse").exists())
                .andExpect(jsonPath("$.erreurs.explication").exists());
    }

    @Test
    void seulLAdminPeutModifierLesQuestions() throws Exception {
        mockMvc.perform(post("/api/admin/quiz/questions").contentType(MediaType.APPLICATION_JSON).content(NOUVELLE))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(post("/api/admin/quiz/questions").header("Authorization", bearer("lea@mail.fr"))
                        .contentType(MediaType.APPLICATION_JSON).content(NOUVELLE))
                .andExpect(status().isForbidden());
    }

    /* ----- Jeu de plateforme ----- */

    @Test
    void unScoreEstEnregistreAvecUnPseudoNettoye() throws Exception {
        envoyerScore("{\"pseudo\":\"  Léa   la   Pro \",\"score\":4200}")
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.pseudo").value("Léa la Pro"))
                .andExpect(jsonPath("$.score").value(4200));
        assertEquals(1, scoreRepository.count());
    }

    @Test
    void unScoreInvalideEstRefuse() throws Exception {
        envoyerScore("{\"pseudo\":\"   \",\"score\":100}").andExpect(status().isBadRequest());
        envoyerScore("{\"pseudo\":\"<b>hack</b>\",\"score\":100}").andExpect(status().isBadRequest());
        envoyerScore("{\"pseudo\":\"Un pseudo beaucoup trop long\",\"score\":100}").andExpect(status().isBadRequest());
        envoyerScore("{\"pseudo\":\"Tom\",\"score\":-5}").andExpect(status().isBadRequest());
        envoyerScore("{\"pseudo\":\"Tom\",\"score\":999999}").andExpect(status().isBadRequest());
        assertEquals(0, scoreRepository.count());
    }

    @Test
    void leClassementNeGardeQueLesMeilleursScoresDuJour() throws Exception {
        LocalDateTime maintenant = LocalDateTime.now();
        scoreRepository.save(new ScoreJeu("Hier", 9000, maintenant.minusDays(1)));
        scoreRepository.save(new ScoreJeu("Tom", 1500, maintenant));
        scoreRepository.save(new ScoreJeu("Léa", 4200, maintenant));
        scoreRepository.save(new ScoreJeu("Sam", 300, maintenant));

        mockMvc.perform(get("/api/jeu/scores").param("limite", "2"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(2)))
                .andExpect(jsonPath("$[0].pseudo").value("Léa"))
                .andExpect(jsonPath("$[0].score").value(4200))
                .andExpect(jsonPath("$[1].pseudo").value("Tom"));
    }

    @Test
    void laLimiteDuClassementEstBornee() throws Exception {
        for (int i = 0; i < 25; i++) {
            scoreRepository.save(new ScoreJeu("Joueur " + i, i * 10, LocalDateTime.now()));
        }
        mockMvc.perform(get("/api/jeu/scores").param("limite", "500"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(20)));
        mockMvc.perform(get("/api/jeu/scores").param("limite", "0"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)));
    }

    @Test
    void chaqueJeuASonPropreClassement() throws Exception {
        envoyerScore("{\"pseudo\":\"Léa\",\"score\":4200,\"jeu\":\"couloirs\"}").andExpect(status().isCreated());
        envoyerScore("{\"pseudo\":\"Tom\",\"score\":9000,\"jeu\":\"chasse-317\"}").andExpect(status().isCreated());

        mockMvc.perform(get("/api/jeu/scores").param("jeu", "couloirs"))
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].pseudo").value("Léa"));
        mockMvc.perform(get("/api/jeu/scores").param("jeu", "chasse-317"))
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].pseudo").value("Tom"));
    }

    @Test
    void sansJeuPreciseCEstCeluiDesCouloirs() throws Exception {
        envoyerScore("{\"pseudo\":\"Léa\",\"score\":4200}").andExpect(status().isCreated());
        envoyerScore("{\"pseudo\":\"Tom\",\"score\":9000,\"jeu\":\"chasse-317\"}").andExpect(status().isCreated());

        mockMvc.perform(get("/api/jeu/scores"))
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].pseudo").value("Léa"));
    }

    @Test
    void leScoreMaximumDependDuJeu() throws Exception {
        envoyerScore("{\"pseudo\":\"Tom\",\"score\":20000,\"jeu\":\"chasse-317\"}").andExpect(status().isCreated());
        envoyerScore("{\"pseudo\":\"Tom\",\"score\":20000,\"jeu\":\"couloirs\"}").andExpect(status().isBadRequest());
        envoyerScore("{\"pseudo\":\"Tom\",\"score\":50001,\"jeu\":\"chasse-317\"}").andExpect(status().isBadRequest());
    }

    @Test
    void unJeuInconnuEstRefuse() throws Exception {
        envoyerScore("{\"pseudo\":\"Tom\",\"score\":100,\"jeu\":\"autre\"}").andExpect(status().isBadRequest());
        assertEquals(0, scoreRepository.count());
    }
}

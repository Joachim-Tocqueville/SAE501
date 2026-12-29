package com.TDB_GRP4.jpo.controller;

import static org.hamcrest.Matchers.hasSize;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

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
import com.TDB_GRP4.jpo.repository.AdminRepository;
import com.TDB_GRP4.jpo.repository.ParticipantRepository;
import com.TDB_GRP4.jpo.repository.ReponseQuestionnaireRepository;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class QuestionnaireControllerTest {

    private static final String COMPLET = """
            {"decouverte":"LYCEE","espaces":["LABO_VR","SALLES_DE_COURS"],
             "accueil":"SATISFAISANT","commentaire":"  Super journée  "}""";
    private static final String MINIMUM = "{\"decouverte\":\"PROCHE\",\"accueil\":\"A_AMELIORER\",\"commentaire\":\"  \"}";

    @Autowired private MockMvc mockMvc;
    @Autowired private PasswordEncoder passwordEncoder;
    @Autowired private AdminRepository adminRepository;
    @Autowired private ParticipantRepository participantRepository;
    @Autowired private ReponseQuestionnaireRepository reponseRepository;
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

    private ResultActions envoyer(String json) throws Exception {
        return mockMvc.perform(post("/api/questionnaire").contentType(MediaType.APPLICATION_JSON).content(json));
    }

    @Test
    void unVisiteurSansCompteRepondEtLAdminLitLaReponse() throws Exception {
        envoyer(MINIMUM).andExpect(status().isNoContent());
        envoyer(COMPLET).andExpect(status().isNoContent());

        mockMvc.perform(get("/api/admin/questionnaire").header("Authorization", bearer("boss@mail.fr")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(2)))
                .andExpect(jsonPath("$[0].decouverte").value("LYCEE"))
                .andExpect(jsonPath("$[0].espaces", hasSize(2)))
                .andExpect(jsonPath("$[0].espaces[0]").value("SALLES_DE_COURS"))
                .andExpect(jsonPath("$[0].accueil").value("SATISFAISANT"))
                .andExpect(jsonPath("$[0].commentaire").value("Super journée"))
                .andExpect(jsonPath("$[1].espaces", hasSize(0)));
    }

    @Test
    void unCommentaireVideEstEnregistreCommeAbsent() throws Exception {
        envoyer(MINIMUM).andExpect(status().isNoContent());
        assertNull(reponseRepository.findAll().getFirst().getCommentaire());
    }

    @Test
    void unTokenExpireNEmpechePasDeRepondre() throws Exception {
        mockMvc.perform(post("/api/questionnaire").header("Authorization", "Bearer token.invalide.expire")
                        .contentType(MediaType.APPLICATION_JSON).content(COMPLET))
                .andExpect(status().isNoContent());
    }

    @Test
    void uneReponseInvalideEstRefusee() throws Exception {
        envoyer("{\"accueil\":\"SATISFAISANT\"}").andExpect(status().isBadRequest());
        envoyer("{\"decouverte\":\"LYCEE\"}").andExpect(status().isBadRequest());
        envoyer("{\"decouverte\":\"INCONNU\",\"accueil\":\"SATISFAISANT\"}").andExpect(status().isBadRequest());
        envoyer("{\"decouverte\":\"LYCEE\",\"accueil\":\"SATISFAISANT\",\"espaces\":[null]}")
                .andExpect(status().isBadRequest());
        envoyer("{\"decouverte\":\"LYCEE\",\"accueil\":\"SATISFAISANT\",\"commentaire\":\"" + "a".repeat(2001) + "\"}")
                .andExpect(status().isBadRequest());
        assertEquals(0, reponseRepository.count());
    }

    @Test
    void lesReponsesSontReserveesAuxAdmins() throws Exception {
        mockMvc.perform(get("/api/admin/questionnaire")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/admin/questionnaire").header("Authorization", bearer("lea@mail.fr")))
                .andExpect(status().isForbidden());
    }
}

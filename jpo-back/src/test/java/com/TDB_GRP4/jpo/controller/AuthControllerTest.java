package com.TDB_GRP4.jpo.controller;

import static org.hamcrest.Matchers.not;
import static org.hamcrest.Matchers.emptyOrNullString;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Assertions;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.transaction.annotation.Transactional;

import com.TDB_GRP4.jpo.modele.Admin;
import com.TDB_GRP4.jpo.modele.Participant;
import com.TDB_GRP4.jpo.repository.AdminRepository;
import com.TDB_GRP4.jpo.repository.ParticipantRepository;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class AuthControllerTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private PasswordEncoder passwordEncoder;
    @Autowired private ParticipantRepository participantRepository;
    @Autowired private AdminRepository adminRepository;

    @BeforeEach
    void creerComptes() {
        participantRepository.save(new Participant("lea", passwordEncoder.encode("motdepasse"),
                "lea@mail.fr", "Martin", "Léa", null, false, true));
        adminRepository.save(new Admin("boss", passwordEncoder.encode("motdepasse"), "boss@mail.fr"));
    }

    private ResultActions login(String corps) throws Exception {
        return mockMvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON).content(corps));
    }

    private String tokenDe(String email) throws Exception {
        String json = login("{\"email\":\"" + email + "\",\"password\":\"motdepasse\"}")
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        return json.replaceAll(".*\"token\"\s*:\s*\"([^\"]+)\".*", "$1");
    }

    @Test
    void login_participant_renvoieTokenEtRole() throws Exception {
        login("{\"email\":\"lea@mail.fr\",\"password\":\"motdepasse\"}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").value(not(emptyOrNullString())))
                .andExpect(jsonPath("$.role").value("PARTICIPANT"));
    }

    @Test
    void login_admin_renvoieRoleAdmin() throws Exception {
        login("{\"email\":\"boss@mail.fr\",\"password\":\"motdepasse\"}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.role").value("ADMIN"));
    }

    @Test
    void login_avecAncienTokenInvalideDansLeHeader_reussit() throws Exception {
        mockMvc.perform(post("/api/auth/login")
                        .header("Authorization", "Bearer abc.def.ghi")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"lea@mail.fr\",\"password\":\"motdepasse\"}"))
                .andExpect(status().isOk());
    }

    @Test
    void login_emailCasseDifferente_reussit() throws Exception {
        login("{\"email\":\"LEA@Mail.fr\",\"password\":\"motdepasse\"}").andExpect(status().isOk());
    }

    @Test
    void login_mauvaisMotDePasse_401() throws Exception {
        login("{\"email\":\"lea@mail.fr\",\"password\":\"faux\"}")
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.message").value("Email ou mot de passe incorrect"));
    }

    @Test
    void login_emailInconnu_401() throws Exception {
        login("{\"email\":\"inconnu@mail.fr\",\"password\":\"motdepasse\"}")
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.message").value("Email ou mot de passe incorrect"));
    }

    @Test
    void login_emailInvalide_400AvecDetail() throws Exception {
        login("{\"email\":\"pas-un-email\",\"password\":\"x\"}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.erreurs.email").exists());
    }

    @Test
    void login_jsonMalForme_400() throws Exception {
        login("{pas du json")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Corps de requête invalide"));
    }

    @Test
    void routeProtegee_sansToken_401() throws Exception {
        mockMvc.perform(get("/api/admin/participants"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.message").value("Authentification requise"));
    }

    @Test
    void routeAdmin_avecTokenParticipant_403() throws Exception {
        mockMvc.perform(get("/api/admin/participants").header("Authorization", "Bearer " + tokenDe("lea@mail.fr")))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.message").value("Accès refusé"));
    }

    @Test
    void routeAdmin_avecTokenAdmin_passeLaSecurite() throws Exception {
        int statut = mockMvc.perform(get("/api/admin/participants")
                        .header("Authorization", "Bearer " + tokenDe("boss@mail.fr")))
                .andReturn().getResponse().getStatus();
        Assertions.assertNotEquals(401, statut);
        Assertions.assertNotEquals(403, statut);
    }

    @Test
    void tokenInvalide_401() throws Exception {
        mockMvc.perform(get("/api/admin/participants").header("Authorization", "Bearer abc.def.ghi"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void cors_preflightDepuisReact_autorise() throws Exception {
        mockMvc.perform(options("/api/auth/login")
                        .header("Origin", "http://localhost:5173")
                        .header("Access-Control-Request-Method", "POST"))
                .andExpect(status().isOk())
                .andExpect(header().string("Access-Control-Allow-Origin", "http://localhost:5173"));
    }

    @Test
    void cors_origineInconnue_refusee() throws Exception {
        mockMvc.perform(options("/api/auth/login")
                        .header("Origin", "http://evil.com")
                        .header("Access-Control-Request-Method", "POST"))
                .andExpect(status().isForbidden());
    }
}

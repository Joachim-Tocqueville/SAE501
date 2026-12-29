package com.TDB_GRP4.jpo.controller;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.LocalDateTime;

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
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.transaction.annotation.Transactional;

import com.TDB_GRP4.jpo.modele.Admin;
import com.TDB_GRP4.jpo.modele.Participant;
import com.TDB_GRP4.jpo.repository.AdminRepository;
import com.TDB_GRP4.jpo.repository.ParticipantRepository;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class ConfirmationControllerTest {

    private static final String FRONT = "http://localhost:3000/inscription?mode=connexion&confirme=";
    private static final String MESSAGE_RENVOI =
            "Si un compte non confirmé existe pour cet email, un nouveau lien a été envoyé.";

    @Autowired private MockMvc mockMvc;
    @Autowired private ParticipantRepository participantRepository;
    @Autowired private AdminRepository adminRepository;
    @Autowired private PasswordEncoder passwordEncoder;
    @MockitoBean private JavaMailSender mailSender;

    /** Inscrit lea@mail.fr via l'API et renvoie son code de confirmation. */
    private String inscrireLea() throws Exception {
        mockMvc.perform(post("/api/auth/inscription").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"prenom\":\"Léa\",\"nom\":\"Martin\",\"email\":\"lea@mail.fr\",\"password\":\"motdepasse\"}"))
                .andExpect(status().isCreated());
        return lea().getTokenConfirmation();
    }

    private Participant lea() {
        return participantRepository.findByEmailIgnoreCase("lea@mail.fr").orElseThrow();
    }

    private ResultActions confirmer(String token) throws Exception {
        return mockMvc.perform(get("/api/auth/confirmer").param("token", token));
    }

    private ResultActions login(String email, String password) throws Exception {
        return mockMvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"" + email + "\",\"password\":\"" + password + "\"}"));
    }

    private ResultActions renvoyer(String email) throws Exception {
        return mockMvc.perform(post("/api/auth/renvoyer-confirmation").contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"" + email + "\"}"));
    }

    @Test
    void confirmer_tokenValide_redirigeEtConfirme() throws Exception {
        String token = inscrireLea();

        confirmer(token)
                .andExpect(status().isFound())
                .andExpect(header().string("Location", FRONT + "1#connexion"));

        assertTrue(lea().getVerifier());
        assertNull(lea().getTokenConfirmation());
        assertNull(lea().getTokenExpiration());
    }

    @Test
    void confirmer_deuxFois_secondeFoisInvalide_compteResteConfirme() throws Exception {
        String token = inscrireLea();
        confirmer(token);

        confirmer(token).andExpect(header().string("Location", FRONT + "0&erreur=invalide#connexion"));

        assertTrue(lea().getVerifier());
    }

    @Test
    void confirmer_tokenExpire_redirigeExpire() throws Exception {
        String token = inscrireLea();
        Participant p = lea();
        p.setTokenExpiration(LocalDateTime.now().minusMinutes(1));
        participantRepository.saveAndFlush(p);

        confirmer(token).andExpect(header().string("Location", FRONT + "0&erreur=expire#connexion"));

        assertFalse(lea().getVerifier());
    }

    @Test
    void confirmer_tokenInconnu_invalide() throws Exception {
        confirmer("nimporte").andExpect(header().string("Location", FRONT + "0&erreur=invalide#connexion"));
    }

    @Test
    void confirmer_sansToken_invalide() throws Exception {
        mockMvc.perform(get("/api/auth/confirmer"))
                .andExpect(status().isFound())
                .andExpect(header().string("Location", FRONT + "0&erreur=invalide#connexion"));
    }

    @Test
    void login_nonConfirme_403() throws Exception {
        inscrireLea();

        login("lea@mail.fr", "motdepasse")
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.message").value("Votre compte n'est pas encore confirmé. Vérifiez vos mails."));
    }

    @Test
    void login_nonConfirme_mauvaisMotDePasse_401() throws Exception {
        inscrireLea();

        login("lea@mail.fr", "mauvais-mdp").andExpect(status().isUnauthorized());
    }

    @Test
    void login_apresConfirmation_200() throws Exception {
        confirmer(inscrireLea());

        login("lea@mail.fr", "motdepasse")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.role").value("PARTICIPANT"));
    }

    @Test
    void login_admin_toujoursAutorise() throws Exception {
        adminRepository.save(new Admin("boss", passwordEncoder.encode("motdepasse"), "boss@mail.fr"));

        login("boss@mail.fr", "motdepasse").andExpect(status().isOk());
    }

    @Test
    void renvoyer_invalideAncienLien() throws Exception {
        String ancien = inscrireLea();

        renvoyer("lea@mail.fr").andExpect(status().isOk());
        String nouveau = lea().getTokenConfirmation();

        assertNotEquals(ancien, nouveau);
        confirmer(ancien).andExpect(header().string("Location", FRONT + "0&erreur=invalide#connexion"));
        confirmer(nouveau).andExpect(header().string("Location", FRONT + "1#connexion"));
        verify(mailSender, times(2)).send(any(SimpleMailMessage.class));
    }

    @Test
    void renvoyer_emailInconnu_200MemeMessageSansMail() throws Exception {
        renvoyer("inconnu@mail.fr")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message").value(MESSAGE_RENVOI));

        verify(mailSender, never()).send(any(SimpleMailMessage.class));
    }

    @Test
    void renvoyer_compteDejaConfirme_200SansMail() throws Exception {
        confirmer(inscrireLea());

        renvoyer("lea@mail.fr")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message").value(MESSAGE_RENVOI));

        verify(mailSender, times(1)).send(any(SimpleMailMessage.class));
    }
}

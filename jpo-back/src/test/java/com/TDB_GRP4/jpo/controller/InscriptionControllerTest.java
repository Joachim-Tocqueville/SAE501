package com.TDB_GRP4.jpo.controller;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.verify;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.LocalDateTime;

import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.mail.MailSendException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.transaction.annotation.Transactional;

import com.TDB_GRP4.jpo.modele.Participant;
import com.TDB_GRP4.jpo.repository.ParticipantRepository;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class InscriptionControllerTest {

    private static final String CORPS_VALIDE =
            "{\"prenom\":\"Léa\",\"nom\":\"Martin\",\"email\":\"lea@mail.fr\",\"password\":\"motdepasse\",\"raison\":\"Découvrir MMI\"}";

    @Autowired private MockMvc mockMvc;
    @Autowired private ParticipantRepository participantRepository;
    @Autowired private PasswordEncoder passwordEncoder;
    @MockitoBean private JavaMailSender mailSender;

    private ResultActions inscrire(String corps) throws Exception {
        return mockMvc.perform(post("/api/auth/inscription").contentType(MediaType.APPLICATION_JSON).content(corps));
    }

    private Participant participantEnBase() {
        return participantRepository.findByEmailIgnoreCase("lea@mail.fr").orElseThrow();
    }

    @Test
    void inscription_valide_201SansMotDePasseNiCode() throws Exception {
        inscrire(CORPS_VALIDE)
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.email").value("lea@mail.fr"))
                .andExpect(jsonPath("$.nom").value("Martin"))
                .andExpect(jsonPath("$.verifier").value(false))
                .andExpect(jsonPath("$.password").doesNotExist())
                .andExpect(jsonPath("$.tokenConfirmation").doesNotExist());
    }

    @Test
    void inscription_enregistreParticipantNonConfirmeAvecMotDePasseHache() throws Exception {
        inscrire(CORPS_VALIDE).andExpect(status().isCreated());

        Participant p = participantEnBase();
        assertFalse(p.getVerifier());
        assertFalse(p.getPresent());
        assertEquals("lea@mail.fr", p.getUsername());
        assertEquals("Découvrir MMI", p.getRaison());
        assertNotEquals("motdepasse", p.getPassword());
        assertTrue(passwordEncoder.matches("motdepasse", p.getPassword()));
        assertNotNull(p.getTokenConfirmation());
        assertTrue(p.getTokenExpiration().isAfter(LocalDateTime.now().plusHours(23)));
        assertTrue(p.getTokenExpiration().isBefore(LocalDateTime.now().plusHours(25)));
    }

    @Test
    void inscription_envoieMailAvecLienDeConfirmation() throws Exception {
        inscrire(CORPS_VALIDE).andExpect(status().isCreated());

        ArgumentCaptor<SimpleMailMessage> mail = ArgumentCaptor.forClass(SimpleMailMessage.class);
        verify(mailSender).send(mail.capture());
        assertArrayEquals(new String[] {"lea@mail.fr"}, mail.getValue().getTo());
        String texte = mail.getValue().getText();
        assertTrue(texte.contains("http://localhost:8080/api/auth/confirmer?token=" + participantEnBase().getTokenConfirmation()));
        assertTrue(texte.contains("Léa"));
    }

    @Test
    void inscription_emailDejaPrisAutreCasse_409() throws Exception {
        participantRepository.save(new Participant("lea@mail.fr", "h", "lea@mail.fr", "M", "L", null, false, true));

        inscrire(CORPS_VALIDE.replace("lea@mail.fr", " Lea@Mail.FR "))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value("Un compte existe déjà avec cet email"));
    }

    @Test
    void inscription_motDePasseTropCourt_400() throws Exception {
        inscrire(CORPS_VALIDE.replace("motdepasse", "1234567"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.erreurs.password").exists());
    }

    @Test
    void inscription_motDePasseTropLong_400() throws Exception {
        inscrire(CORPS_VALIDE.replace("motdepasse", "a".repeat(73)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.erreurs.password").exists());
    }

    @Test
    void inscription_nomManquant_400() throws Exception {
        inscrire(CORPS_VALIDE.replace("\"nom\":\"Martin\",", ""))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.erreurs.nom").exists());
    }

    @Test
    void inscription_mailEnEchec_compteQuandMemeCree() throws Exception {
        doThrow(new MailSendException("smtp éteint")).when(mailSender).send(any(SimpleMailMessage.class));

        inscrire(CORPS_VALIDE).andExpect(status().isCreated());

        assertTrue(participantRepository.findByEmailIgnoreCase("lea@mail.fr").isPresent());
    }
}

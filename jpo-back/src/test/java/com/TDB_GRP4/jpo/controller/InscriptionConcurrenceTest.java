package com.TDB_GRP4.jpo.controller;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.doReturn;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.context.bean.override.mockito.MockitoSpyBean;
import org.springframework.test.web.servlet.MockMvc;

import com.TDB_GRP4.jpo.modele.Participant;
import com.TDB_GRP4.jpo.repository.ParticipantRepository;
import com.TDB_GRP4.jpo.repository.PersonneRepository;

/**
 * Double-clic sur "S'inscrire" : deux requêtes passent la vérification "email libre"
 * en même temps, la seconde se heurte à la contrainte unique en base.
 * Non @Transactional pour que l'enregistrement soit vraiment validé (commit) en base.
 */
@SpringBootTest
@AutoConfigureMockMvc
class InscriptionConcurrenceTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private ParticipantRepository participantRepository;
    @MockitoSpyBean private PersonneRepository personneRepository;
    @MockitoBean private JavaMailSender mailSender;

    @AfterEach
    void nettoyer() {
        participantRepository.findByEmailIgnoreCase("double@mail.fr").ifPresent(participantRepository::delete);
    }

    @Test
    void inscription_emailPrisEntreLaVerificationEtLEnregistrement_409SansMail() throws Exception {
        participantRepository.save(new Participant("double@mail.fr", "h", "double@mail.fr", "D", "D", null, false, true));
        // Simule la course : la vérification ne voit pas encore le compte créé par l'autre requête
        doReturn(false).when(personneRepository).existsByEmailIgnoreCase(anyString());

        mockMvc.perform(post("/api/auth/inscription").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"prenom\":\"D\",\"nom\":\"D\",\"email\":\"double@mail.fr\",\"password\":\"motdepasse\"}"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value("Un compte existe déjà avec cet email"));

        verify(mailSender, never()).send(any(SimpleMailMessage.class));
    }
}

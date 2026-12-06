package com.TDB_GRP4.jpo.controller;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

import org.junit.jupiter.api.BeforeEach;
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

import jakarta.persistence.EntityManager;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class EvenementSuppressionTest {

    private static final String URL = "/api/admin/evenements/";
    private static final LocalDateTime JPO = LocalDateTime.of(2027, 1, 30, 0, 0);

    @Autowired private MockMvc mockMvc;
    @Autowired private PasswordEncoder passwordEncoder;
    @Autowired private ParticipantRepository participantRepository;
    @Autowired private AdminRepository adminRepository;
    @Autowired private EvenementRepository evenementRepository;
    @Autowired private InscriptionRepository inscriptionRepository;
    @Autowired private EntityManager entityManager;
    @MockitoBean private JavaMailSender mailSender;

    private Participant lea;
    private Participant tom;

    @BeforeEach
    void creerComptes() {
        lea = participantRepository.save(new Participant("lea@mail.fr", passwordEncoder.encode("motdepasse"),
                "lea@mail.fr", "Martin", "Léa", null, false, true));
        tom = participantRepository.save(new Participant("tom@mail.fr", passwordEncoder.encode("motdepasse"),
                "tom@mail.fr", "Durand", "Tom", null, false, true));
        adminRepository.save(new Admin("boss", passwordEncoder.encode("motdepasse"), "boss@mail.fr"));
    }

    private String tokenDe(String email) throws Exception {
        String json = mockMvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + email + "\",\"password\":\"motdepasse\"}"))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        return json.replaceAll(".*\"token\"\\s*:\\s*\"([^\"]+)\".*", "$1");
    }

    private ResultActions supprimer(Long id) throws Exception {
        return mockMvc.perform(delete(URL + id).header("Authorization", "Bearer " + tokenDe("boss@mail.fr")));
    }

    private Evenement atelierVR() {
        Evenement e = new Evenement("Atelier VR", "Casques", TypeEvenement.ATELIER,
                JPO.withHour(10), JPO.withHour(11), "Salle 101", 12);
        e.ajouterRessource(new Ressource(null, "Programme", "pdf", "http://exemple.fr/programme.pdf"));
        return evenementRepository.save(e);
    }

    private Evenement atelierVRAvecLeaEtTom() {
        Evenement e = atelierVR();
        inscriptionRepository.save(new Inscription(lea, e, LocalDateTime.now()));
        inscriptionRepository.save(new Inscription(tom, e, LocalDateTime.now()));
        return e;
    }

    @Test
    void supprimer_avecInscrits_supprimeToutEtPrevientChacun() throws Exception {
        Evenement e = atelierVRAvecLeaEtTom();
        Long ressourceId = e.getRessources().get(0).getId();

        supprimer(e.getId())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message").value("Atelier supprimé"))
                .andExpect(jsonPath("$.inscritsPrevenus").value(2))
                .andExpect(jsonPath("$.inscritsNonPrevenus").value(0));

        assertFalse(evenementRepository.existsById(e.getId()));
        assertEquals(0, inscriptionRepository.countByEvenementId(e.getId()));
        entityManager.clear();
        assertNull(entityManager.find(Ressource.class, ressourceId));

        ArgumentCaptor<SimpleMailMessage> captor = ArgumentCaptor.forClass(SimpleMailMessage.class);
        verify(mailSender, times(2)).send(captor.capture());
        List<SimpleMailMessage> mails = captor.getAllValues();
        Set<String> destinataires = mails.stream().map(m -> m.getTo()[0]).collect(Collectors.toSet());
        assertEquals(Set.of("lea@mail.fr", "tom@mail.fr"), destinataires);

        SimpleMailMessage mailLea = mails.stream().filter(m -> m.getTo()[0].equals("lea@mail.fr")).findFirst().orElseThrow();
        assertEquals("Annulation : Atelier VR — JPO de l'IUT de Meaux", mailLea.getSubject());
        assertTrue(mailLea.getText().contains("Bonjour Léa"));
        assertTrue(mailLea.getText().contains("30/01/2027"));
        assertTrue(mailLea.getText().contains("10h00"));
    }

    @Test
    void supprimer_neSupprimePasLesParticipants() throws Exception {
        Evenement e = atelierVRAvecLeaEtTom();

        supprimer(e.getId()).andExpect(status().isOk());

        assertTrue(participantRepository.existsById(lea.getId()));
        assertTrue(participantRepository.existsById(tom.getId()));
    }

    @Test
    void supprimer_sansInscrit_200SansMail() throws Exception {
        Evenement e = atelierVR();

        supprimer(e.getId())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.inscritsPrevenus").value(0));

        assertFalse(evenementRepository.existsById(e.getId()));
        verify(mailSender, never()).send(any(SimpleMailMessage.class));
    }

    @Test
    void supprimer_echecPremierMail_continueEtSupprime() throws Exception {
        Evenement e = atelierVRAvecLeaEtTom();
        doThrow(new MailSendException("SMTP KO")).doNothing().when(mailSender).send(any(SimpleMailMessage.class));

        supprimer(e.getId())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.inscritsPrevenus").value(1))
                .andExpect(jsonPath("$.inscritsNonPrevenus").value(1));

        verify(mailSender, times(2)).send(any(SimpleMailMessage.class));
        assertFalse(evenementRepository.existsById(e.getId()));
    }

    @Test
    void supprimer_inexistant_404SansMail() throws Exception {
        supprimer(999999L)
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message").value("Atelier introuvable"));

        verify(mailSender, never()).send(any(SimpleMailMessage.class));
    }

    @Test
    void supprimer_tokenParticipant_403() throws Exception {
        Evenement e = atelierVR();

        mockMvc.perform(delete(URL + e.getId()).header("Authorization", "Bearer " + tokenDe("lea@mail.fr")))
                .andExpect(status().isForbidden());

        assertTrue(evenementRepository.existsById(e.getId()));
    }
}

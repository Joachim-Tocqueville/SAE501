package com.TDB_GRP4.jpo.controller;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.LocalDateTime;
import java.util.List;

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
import com.TDB_GRP4.jpo.modele.Participant;
import com.TDB_GRP4.jpo.modele.Retour;
import com.TDB_GRP4.jpo.modele.TypeEvenement;
import com.TDB_GRP4.jpo.repository.AdminRepository;
import com.TDB_GRP4.jpo.repository.EvenementRepository;
import com.TDB_GRP4.jpo.repository.InscriptionRepository;
import com.TDB_GRP4.jpo.repository.ParticipantRepository;
import com.TDB_GRP4.jpo.repository.RetourRepository;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class PresenceAvisControllerTest {

    private static final String URL = "/api/participant/evenements";

    @Autowired private MockMvc mockMvc;
    @Autowired private PasswordEncoder passwordEncoder;
    @Autowired private ParticipantRepository participantRepository;
    @Autowired private AdminRepository adminRepository;
    @Autowired private EvenementRepository evenementRepository;
    @Autowired private InscriptionRepository inscriptionRepository;
    @Autowired private RetourRepository retourRepository;
    @MockitoBean private JavaMailSender mailSender;

    private Participant lea;
    private Participant tom;
    /** Atelier en cours (commencé il y a 1 h, finit dans 1 h), Léa inscrite. */
    private Evenement enCours;

    @BeforeEach
    void preparer() {
        lea = participantRepository.save(new Participant("lea@mail.fr", passwordEncoder.encode("motdepasse"),
                "lea@mail.fr", "Martin", "Léa", null, false, true));
        tom = participantRepository.save(new Participant("tom@mail.fr", passwordEncoder.encode("motdepasse"),
                "tom@mail.fr", "Durand", "Tom", null, false, true));
        adminRepository.save(new Admin("boss", passwordEncoder.encode("motdepasse"), "boss@mail.fr"));
        LocalDateTime maintenant = LocalDateTime.now();
        enCours = atelier(maintenant.minusHours(1), maintenant.plusHours(1));
        inscriptionRepository.save(new Inscription(lea, enCours, LocalDateTime.now()));
    }

    private Evenement atelier(LocalDateTime debut, LocalDateTime fin) {
        return evenementRepository.save(new Evenement("Atelier robot", "desc", TypeEvenement.ATELIER, debut, fin, "Salle 101", 12));
    }

    private String bearer(String email) throws Exception {
        String json = mockMvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + email + "\",\"password\":\"motdepasse\"}"))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        return "Bearer " + json.replaceAll(".*\"token\"\\s*:\\s*\"([^\"]+)\".*", "$1");
    }

    private ResultActions scanner(String email, Long id, String code) throws Exception {
        return mockMvc.perform(post(URL + "/" + id + "/presence").header("Authorization", bearer(email))
                .contentType(MediaType.APPLICATION_JSON).content("{\"code\":\"" + code + "\"}"));
    }

    private boolean presente(Participant p, Evenement e) {
        return Boolean.TRUE.equals(inscriptionRepository.findByParticipantIdAndEvenementId(p.getId(), e.getId())
                .orElseThrow().getPresent());
    }

    @Test
    void presence_codeValide_200_etPresentEnBase() throws Exception {
        scanner("lea@mail.fr", enCours.getId(), enCours.getCodePresence())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.evenementId").value(enCours.getId()))
                .andExpect(jsonPath("$.titre").value("Atelier robot"))
                .andExpect(jsonPath("$.present").value(true))
                .andExpect(jsonPath("$.avis").doesNotExist());

        assertTrue(presente(lea, enCours));
    }

    @Test
    void presence_deuxFois_200() throws Exception {
        scanner("lea@mail.fr", enCours.getId(), enCours.getCodePresence()).andExpect(status().isOk());
        scanner("lea@mail.fr", enCours.getId(), enCours.getCodePresence())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.present").value(true));
    }

    @Test
    void presence_codeAvecEspaces_200() throws Exception {
        scanner("lea@mail.fr", enCours.getId(), "  " + enCours.getCodePresence() + " ").andExpect(status().isOk());
    }

    @Test
    void presence_codeFaux_403() throws Exception {
        scanner("lea@mail.fr", enCours.getId(), "mauvais")
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.message").value("QR code invalide pour cet atelier"));

        assertFalse(presente(lea, enCours));
    }

    @Test
    void presence_codeVide_400() throws Exception {
        scanner("lea@mail.fr", enCours.getId(), "").andExpect(status().isBadRequest());
    }

    @Test
    void presence_avantDebut_409() throws Exception {
        Evenement plusTard = atelier(LocalDateTime.now().plusHours(1), LocalDateTime.now().plusHours(2));
        inscriptionRepository.save(new Inscription(lea, plusTard, LocalDateTime.now()));

        scanner("lea@mail.fr", plusTard.getId(), plusTard.getCodePresence())
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value("Cet atelier n'a pas encore commencé"));
    }

    @Test
    void presence_dansLaMarge_200() throws Exception {
        Evenement fini = atelier(LocalDateTime.now().minusHours(1), LocalDateTime.now().minusMinutes(20));
        inscriptionRepository.save(new Inscription(lea, fini, LocalDateTime.now()));

        scanner("lea@mail.fr", fini.getId(), fini.getCodePresence()).andExpect(status().isOk());
    }

    @Test
    void presence_apresMarge_409() throws Exception {
        Evenement fini = atelier(LocalDateTime.now().minusHours(2), LocalDateTime.now().minusMinutes(40));
        inscriptionRepository.save(new Inscription(lea, fini, LocalDateTime.now()));

        scanner("lea@mail.fr", fini.getId(), fini.getCodePresence())
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value("Cet atelier est terminé, la présence ne peut plus être confirmée"));
    }

    @Test
    void presence_nonInscrit_409() throws Exception {
        scanner("tom@mail.fr", enCours.getId(), enCours.getCodePresence())
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value("Vous n'êtes pas inscrit à cet atelier"));

        assertFalse(inscriptionRepository.existsByParticipantIdAndEvenementId(tom.getId(), enCours.getId()));
    }

    @Test
    void presence_atelierInexistant_404() throws Exception {
        scanner("lea@mail.fr", 999999L, "peu-importe").andExpect(status().isNotFound());
    }

    @Test
    void presence_sansToken_401() throws Exception {
        mockMvc.perform(post(URL + "/" + enCours.getId() + "/presence").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"code\":\"" + enCours.getCodePresence() + "\"}"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void presence_admin_403() throws Exception {
        scanner("boss@mail.fr", enCours.getId(), enCours.getCodePresence()).andExpect(status().isForbidden());
        assertEquals(0, retourRepository.count());
    }

    private ResultActions donnerAvis(String email, Long id, String contenu) throws Exception {
        return mockMvc.perform(put(URL + "/" + id + "/avis").header("Authorization", bearer(email))
                .contentType(MediaType.APPLICATION_JSON).content("{\"contenu\":\"" + contenu + "\"}"));
    }

    private void marquerPresente(Participant p, Evenement e) {
        inscriptionRepository.findByParticipantIdAndEvenementId(p.getId(), e.getId()).orElseThrow().setPresent(true);
    }

    @Test
    void avis_apresPresence_200() throws Exception {
        scanner("lea@mail.fr", enCours.getId(), enCours.getCodePresence()).andExpect(status().isOk());

        donnerAvis("lea@mail.fr", enCours.getId(), "Très bien")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.present").value(true))
                .andExpect(jsonPath("$.avis").value("Très bien"));

        List<Retour> avis = retourRepository.findByEvenementIdOrderByDateAsc(enCours.getId());
        assertEquals(1, avis.size());
        assertEquals(lea.getId(), avis.get(0).getParticipant().getId());
    }

    @Test
    void avis_deuxFois_remplaceLePremier() throws Exception {
        marquerPresente(lea, enCours);

        donnerAvis("lea@mail.fr", enCours.getId(), "Bien").andExpect(status().isOk());
        donnerAvis("lea@mail.fr", enCours.getId(), "Finalement génial").andExpect(status().isOk());

        List<Retour> avis = retourRepository.findByEvenementIdOrderByDateAsc(enCours.getId());
        assertEquals(1, avis.size());
        assertEquals("Finalement génial", avis.get(0).getContenu());
    }

    @Test
    void avis_sansPresence_409() throws Exception {
        donnerAvis("lea@mail.fr", enCours.getId(), "Très bien")
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value("Confirmez d'abord votre présence en scannant le QR code de l'atelier"));

        assertEquals(0, retourRepository.count());
    }

    @Test
    void avis_nonInscrit_409() throws Exception {
        donnerAvis("tom@mail.fr", enCours.getId(), "Très bien").andExpect(status().isConflict());
    }

    @Test
    void avis_vide_400() throws Exception {
        marquerPresente(lea, enCours);
        donnerAvis("lea@mail.fr", enCours.getId(), "   ").andExpect(status().isBadRequest());
    }

    @Test
    void avis_tropLong_400() throws Exception {
        marquerPresente(lea, enCours);
        donnerAvis("lea@mail.fr", enCours.getId(), "a".repeat(2001)).andExpect(status().isBadRequest());
    }

    @Test
    void presence_apresAvis_renvoieLAvis() throws Exception {
        scanner("lea@mail.fr", enCours.getId(), enCours.getCodePresence()).andExpect(status().isOk());
        donnerAvis("lea@mail.fr", enCours.getId(), "Très bien").andExpect(status().isOk());

        scanner("lea@mail.fr", enCours.getId(), enCours.getCodePresence())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.avis").value("Très bien"));
    }

    @Test
    void avis_apresLaFinDeLAtelier_200() throws Exception {
        Evenement fini = atelier(LocalDateTime.now().minusHours(4), LocalDateTime.now().minusHours(2));
        inscriptionRepository.save(new Inscription(lea, fini, LocalDateTime.now()));
        marquerPresente(lea, fini);

        donnerAvis("lea@mail.fr", fini.getId(), "Très bien").andExpect(status().isOk());
    }

    @Test
    void avis_atelierInexistant_404() throws Exception {
        donnerAvis("lea@mail.fr", 999999L, "Très bien").andExpect(status().isNotFound());
    }
}

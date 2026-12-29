package com.TDB_GRP4.jpo.controller;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.LocalDateTime;
import java.util.Arrays;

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

import jakarta.persistence.EntityManager;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class PresenceAvisAdminControllerTest {

    private static final String URL = "/api/admin/evenements/";
    private static final byte[] SIGNATURE_PNG = {(byte) 0x89, 'P', 'N', 'G', 0x0D, 0x0A, 0x1A, 0x0A};

    @Autowired private MockMvc mockMvc;
    @Autowired private PasswordEncoder passwordEncoder;
    @Autowired private ParticipantRepository participantRepository;
    @Autowired private AdminRepository adminRepository;
    @Autowired private EvenementRepository evenementRepository;
    @Autowired private InscriptionRepository inscriptionRepository;
    @Autowired private RetourRepository retourRepository;
    @Autowired private EntityManager entityManager;
    @MockitoBean private JavaMailSender mailSender;

    private Participant lea;
    private Participant tom;
    /** Atelier en cours, Léa et Tom inscrits. */
    private Evenement atelier;

    @BeforeEach
    void preparer() {
        lea = participantRepository.save(new Participant("lea@mail.fr", passwordEncoder.encode("motdepasse"),
                "lea@mail.fr", "Martin", "Léa", null, false, true));
        tom = participantRepository.save(new Participant("tom@mail.fr", passwordEncoder.encode("motdepasse"),
                "tom@mail.fr", "Durand", "Tom", null, false, true));
        adminRepository.save(new Admin("boss", passwordEncoder.encode("motdepasse"), "boss@mail.fr"));
        LocalDateTime maintenant = LocalDateTime.now();
        atelier = evenementRepository.save(new Evenement("Atelier robot", "desc", TypeEvenement.ATELIER,
                maintenant.minusHours(1), maintenant.plusHours(1), "Salle 101", 12));
        inscriptionRepository.save(new Inscription(lea, atelier, LocalDateTime.now()));
        inscriptionRepository.save(new Inscription(tom, atelier, LocalDateTime.now()));
    }

    private String bearer(String email) throws Exception {
        String json = mockMvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + email + "\",\"password\":\"motdepasse\"}"))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        return "Bearer " + json.replaceAll(".*\"token\"\\s*:\\s*\"([^\"]+)\".*", "$1");
    }

    private String admin() throws Exception {
        return bearer("boss@mail.fr");
    }

    @Test
    void lien_200_contientIdEtCode() throws Exception {
        mockMvc.perform(get(URL + atelier.getId() + "/qrcode/lien").header("Authorization", admin()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.lien").value(
                        "http://localhost:3000/presence/" + atelier.getId() + "?code=" + atelier.getCodePresence()));
    }

    @Test
    void lien_atelierSansCode_genereUnCode() throws Exception {
        entityManager.flush();
        entityManager.createQuery("update Evenement e set e.codePresence = null where e.id = :id")
                .setParameter("id", atelier.getId()).executeUpdate();
        entityManager.clear();

        String json = mockMvc.perform(get(URL + atelier.getId() + "/qrcode/lien").header("Authorization", admin()))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();

        String code = evenementRepository.findById(atelier.getId()).orElseThrow().getCodePresence();
        assertEquals(22, code.length());
        assertTrue(json.contains("?code=" + code));
    }

    @Test
    void qrcode_200_png() throws Exception {
        byte[] image = mockMvc.perform(get(URL + atelier.getId() + "/qrcode").header("Authorization", admin()))
                .andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.IMAGE_PNG))
                .andReturn().getResponse().getContentAsByteArray();

        assertArrayEquals(SIGNATURE_PNG, Arrays.copyOf(image, 8));
    }

    @Test
    void regenerer_ancienCodeRefuse() throws Exception {
        String ancien = atelier.getCodePresence();

        mockMvc.perform(post(URL + atelier.getId() + "/qrcode/regenerer").header("Authorization", admin()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.lien").exists());
        String nouveau = evenementRepository.findById(atelier.getId()).orElseThrow().getCodePresence();
        assertNotEquals(ancien, nouveau);

        String lea = bearer("lea@mail.fr");
        mockMvc.perform(post("/api/participant/evenements/" + atelier.getId() + "/presence").header("Authorization", lea)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"code\":\"" + ancien + "\"}"))
                .andExpect(status().isForbidden());
        mockMvc.perform(post("/api/participant/evenements/" + atelier.getId() + "/presence").header("Authorization", lea)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"code\":\"" + nouveau + "\"}"))
                .andExpect(status().isOk());
    }

    @Test
    void presences_compteInscritsEtPresents() throws Exception {
        inscriptionRepository.findByParticipantIdAndEvenementId(lea.getId(), atelier.getId()).orElseThrow().setPresent(true);

        mockMvc.perform(get(URL + atelier.getId() + "/presences").header("Authorization", admin()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.evenementId").value(atelier.getId()))
                .andExpect(jsonPath("$.titre").value("Atelier robot"))
                .andExpect(jsonPath("$.inscrits").value(2))
                .andExpect(jsonPath("$.presents").value(1))
                // triés par nom : Durand (Tom) puis Martin (Léa)
                .andExpect(jsonPath("$.participants[0].email").value("tom@mail.fr"))
                .andExpect(jsonPath("$.participants[0].present").value(false))
                .andExpect(jsonPath("$.participants[1].email").value("lea@mail.fr"))
                .andExpect(jsonPath("$.participants[1].present").value(true));
    }

    @Test
    void avis_listeLesAvisDeLAtelier() throws Exception {
        retourRepository.save(new Retour(lea, atelier, "Très bien", LocalDateTime.now().minusMinutes(5)));
        retourRepository.save(new Retour(tom, atelier, "Trop court", LocalDateTime.now()));

        mockMvc.perform(get(URL + atelier.getId() + "/avis").header("Authorization", admin()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].contenu").value("Très bien"))
                .andExpect(jsonPath("$[0].nom").value("Martin"))
                .andExpect(jsonPath("$[0].prenom").value("Léa"))
                .andExpect(jsonPath("$[0].date").exists())
                .andExpect(jsonPath("$[1].contenu").value("Trop court"));
    }

    @Test
    void routesAdmin_participant_403() throws Exception {
        mockMvc.perform(get(URL + atelier.getId() + "/qrcode/lien").header("Authorization", bearer("lea@mail.fr")))
                .andExpect(status().isForbidden());
    }

    @Test
    void routesAdmin_atelierInexistant_404() throws Exception {
        mockMvc.perform(get(URL + "999999/qrcode/lien").header("Authorization", admin())).andExpect(status().isNotFound());
        mockMvc.perform(get(URL + "999999/qrcode").header("Authorization", admin())).andExpect(status().isNotFound());
        mockMvc.perform(get(URL + "999999/presences").header("Authorization", admin())).andExpect(status().isNotFound());
        mockMvc.perform(get(URL + "999999/avis").header("Authorization", admin())).andExpect(status().isNotFound());
    }

    @Test
    void codePresence_jamaisDansLesListesDAteliers() throws Exception {
        mockMvc.perform(get(URL + atelier.getId()).header("Authorization", admin()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.codePresence").doesNotExist());
        mockMvc.perform(get("/api/evenements"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].codePresence").doesNotExist());
        mockMvc.perform(get("/api/participant/evenements").header("Authorization", bearer("lea@mail.fr")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].codePresence").doesNotExist());
    }
}

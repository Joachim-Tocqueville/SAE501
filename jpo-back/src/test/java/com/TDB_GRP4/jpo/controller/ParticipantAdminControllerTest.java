package com.TDB_GRP4.jpo.controller;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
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
import com.TDB_GRP4.jpo.modele.Participant;
import com.TDB_GRP4.jpo.modele.TypeEvenement;
import com.TDB_GRP4.jpo.repository.AdminRepository;
import com.TDB_GRP4.jpo.repository.EvenementRepository;
import com.TDB_GRP4.jpo.repository.InscriptionRepository;
import com.TDB_GRP4.jpo.repository.ParticipantRepository;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class ParticipantAdminControllerTest {

    private static final LocalDateTime J = LocalDateTime.now().plusDays(1).withHour(0).withMinute(0).withSecond(0).withNano(0);
    private static final String URL = "/api/admin/participants";

    @Autowired private MockMvc mockMvc;
    @Autowired private PasswordEncoder passwordEncoder;
    @Autowired private ParticipantRepository participantRepository;
    @Autowired private AdminRepository adminRepository;
    @Autowired private EvenementRepository evenementRepository;
    @Autowired private InscriptionRepository inscriptionRepository;
    @MockitoBean private JavaMailSender mailSender;

    private Participant lea;
    private Participant tom;
    private Participant zoe;
    private Admin admin;

    @BeforeEach
    void creerComptes() {
        lea = participant("lea@mail.fr", "Martin", "Léa");
        tom = participant("tom@mail.fr", "Durand", "Tom");
        zoe = participant("zoe@exemple.org", "Adam", "Zoé");
        admin = adminRepository.save(new Admin("boss", passwordEncoder.encode("motdepasse"), "boss@mail.fr"));
    }

    private Participant participant(String email, String nom, String prenom) {
        return participantRepository.save(new Participant(email, passwordEncoder.encode("motdepasse"),
                email, nom, prenom, "Découvrir MMI", false, true));
    }

    private ResultActions login(String email) throws Exception {
        return mockMvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"" + email + "\",\"password\":\"motdepasse\"}"));
    }

    private String bearer(String email) throws Exception {
        String json = login(email).andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        return "Bearer " + json.replaceAll(".*\"token\"\\s*:\\s*\"([^\"]+)\".*", "$1");
    }

    private ResultActions lister(String recherche) throws Exception {
        var req = get(URL).header("Authorization", bearer("boss@mail.fr"));
        if (recherche != null) {
            req = req.param("recherche", recherche);
        }
        return mockMvc.perform(req);
    }

    private ResultActions modifier(Long id, String corps) throws Exception {
        return mockMvc.perform(put(URL + "/" + id).header("Authorization", bearer("boss@mail.fr"))
                .contentType(MediaType.APPLICATION_JSON).content(corps));
    }

    private static String corps(String nom, String prenom, String email, String raison) {
        return "{\"nom\":\"" + nom + "\",\"prenom\":\"" + prenom + "\",\"email\":\"" + email + "\",\"raison\":\"" + raison + "\"}";
    }

    private void inscrireLeaADeuxAteliers() {
        Evenement apresMidi = evenementRepository.save(new Evenement("Visite", "d", TypeEvenement.VISITE,
                J.withHour(14), J.withHour(15), "Hall", 20));
        Evenement matin = evenementRepository.save(new Evenement("Atelier VR", "d", TypeEvenement.ATELIER,
                J.withHour(10), J.withHour(11), "Salle 101", 12));
        inscriptionRepository.save(new Inscription(lea, apresMidi, LocalDateTime.now()));
        inscriptionRepository.save(new Inscription(lea, matin, LocalDateTime.now()));
    }

    @Test
    void lister_trieParNomPuisPrenom() throws Exception {
        lister(null)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(3))
                .andExpect(jsonPath("$[0].nom").value("Adam"))
                .andExpect(jsonPath("$[1].nom").value("Durand"))
                .andExpect(jsonPath("$[2].nom").value("Martin"))
                .andExpect(jsonPath("$[0].password").doesNotExist())
                .andExpect(jsonPath("$[0].ateliers").doesNotExist());
    }

    @Test
    void lister_rechercheSurNomOuPrenom() throws Exception {
        lister("lé")
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].prenom").value("Léa"));
        lister("dur")
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].prenom").value("Tom"));
    }

    @Test
    void lister_rechercheSurEmailSansCasse() throws Exception {
        lister("EXEMPLE.ORG")
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].email").value("zoe@exemple.org"));
    }

    @Test
    void lister_rechercheVide_tousLesParticipants() throws Exception {
        lister("   ").andExpect(jsonPath("$.length()").value(3));
    }

    @Test
    void lister_nombreInscriptions() throws Exception {
        inscrireLeaADeuxAteliers();

        lister("lea").andExpect(jsonPath("$[0].nombreInscriptions").value(2));
    }

    @Test
    void lister_sansToken_401() throws Exception {
        mockMvc.perform(get(URL)).andExpect(status().isUnauthorized());
    }

    @Test
    void lister_tokenParticipant_403() throws Exception {
        mockMvc.perform(get(URL).header("Authorization", bearer("lea@mail.fr"))).andExpect(status().isForbidden());
    }

    @Test
    void detail_avecAteliers() throws Exception {
        inscrireLeaADeuxAteliers();

        mockMvc.perform(get(URL + "/" + lea.getId()).header("Authorization", bearer("boss@mail.fr")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value("lea@mail.fr"))
                .andExpect(jsonPath("$.nombreInscriptions").value(2))
                .andExpect(jsonPath("$.ateliers.length()").value(2))
                .andExpect(jsonPath("$.ateliers[0].titre").value("Atelier VR"))
                .andExpect(jsonPath("$.ateliers[1].titre").value("Visite"))
                .andExpect(jsonPath("$.tokenConfirmation").doesNotExist())
                .andExpect(jsonPath("$.password").doesNotExist());
    }

    @Test
    void detail_inexistant_404() throws Exception {
        mockMvc.perform(get(URL + "/999999").header("Authorization", bearer("boss@mail.fr")))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message").value("Participant introuvable"));
    }

    @Test
    void detail_idAdmin_404() throws Exception {
        mockMvc.perform(get(URL + "/" + admin.getId()).header("Authorization", bearer("boss@mail.fr")))
                .andExpect(status().isNotFound());
    }

    @Test
    void modifier_valide_200() throws Exception {
        modifier(tom.getId(), corps("Dupont", "Thomas", "tom@mail.fr", "Curieux"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nom").value("Dupont"));

        Participant relu = participantRepository.findById(tom.getId()).orElseThrow();
        assertEquals("Dupont", relu.getNom());
        assertEquals("Thomas", relu.getPrenom());
        assertEquals("Curieux", relu.getRaison());
    }

    @Test
    void modifier_memeEmail_200() throws Exception {
        modifier(lea.getId(), corps("Martin", "Léa", "LEA@mail.fr", "Découvrir MMI"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value("lea@mail.fr"));
    }

    @Test
    void modifier_emailPrisParUnAutre_409() throws Exception {
        modifier(lea.getId(), corps("Martin", "Léa", "tom@mail.fr", ""))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value("Un compte existe déjà avec cet email"));
        modifier(lea.getId(), corps("Martin", "Léa", "boss@mail.fr", ""))
                .andExpect(status().isConflict());

        assertEquals("lea@mail.fr", participantRepository.findById(lea.getId()).orElseThrow().getEmail());
    }

    @Test
    void modifier_email_normaliseEtAncienTokenInvalide() throws Exception {
        String ancienToken = bearer("lea@mail.fr");

        modifier(lea.getId(), corps("Martin", "Léa", " Lea.Nouveau@Mail.FR ", ""))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value("lea.nouveau@mail.fr"));

        Participant relu = participantRepository.findById(lea.getId()).orElseThrow();
        assertEquals("lea.nouveau@mail.fr", relu.getEmail());
        assertEquals("lea.nouveau@mail.fr", relu.getUsername());
        mockMvc.perform(get("/api/participant/evenements").header("Authorization", ancienToken))
                .andExpect(status().isUnauthorized());
        login("lea.nouveau@mail.fr").andExpect(status().isOk());
    }

    @Test
    void modifier_nomVide_400() throws Exception {
        modifier(lea.getId(), corps(" ", "Léa", "lea@mail.fr", ""))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.erreurs.nom").exists());
    }

    @Test
    void modifier_emailInvalide_400() throws Exception {
        modifier(lea.getId(), corps("Martin", "Léa", "pas-un-email", ""))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.erreurs.email").exists());
    }

    @Test
    void modifier_inexistant_404() throws Exception {
        modifier(999999L, corps("Martin", "Léa", "x@mail.fr", "")).andExpect(status().isNotFound());
    }
}

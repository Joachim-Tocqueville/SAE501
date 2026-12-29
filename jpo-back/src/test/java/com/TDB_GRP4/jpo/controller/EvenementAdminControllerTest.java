package com.TDB_GRP4.jpo.controller;

import static org.hamcrest.Matchers.endsWith;
import static org.hamcrest.Matchers.startsWith;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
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
class EvenementAdminControllerTest {

    private static final String URL = "/api/admin/evenements";
    private static final String CORPS_VALIDE = corps("Atelier VR", "ATELIER", "2027-01-30T10:00:00", "2027-01-30T11:00:00", "12");
    private static final LocalDateTime JPO = LocalDateTime.of(2027, 1, 30, 0, 0);

    @Autowired private MockMvc mockMvc;
    @Autowired private PasswordEncoder passwordEncoder;
    @Autowired private ParticipantRepository participantRepository;
    @Autowired private AdminRepository adminRepository;
    @Autowired private EvenementRepository evenementRepository;
    @Autowired private InscriptionRepository inscriptionRepository;
    @MockitoBean private JavaMailSender mailSender;

    private Participant lea;
    private Participant tom;

    /** Construit un corps JSON ; une valeur null omet le champ. */
    private static String corps(String titre, String type, String debut, String fin, String capacite) {
        StringBuilder sb = new StringBuilder("{\"description\":\"Casques\",\"lieu\":\"Salle 101\"");
        if (titre != null) sb.append(",\"titre\":\"").append(titre).append('"');
        if (type != null) sb.append(",\"type\":\"").append(type).append('"');
        if (debut != null) sb.append(",\"dateDebut\":\"").append(debut).append('"');
        if (fin != null) sb.append(",\"dateFin\":\"").append(fin).append('"');
        if (capacite != null) sb.append(",\"capaciteMax\":").append(capacite);
        return sb.append('}').toString();
    }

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

    private String admin() throws Exception {
        return "Bearer " + tokenDe("boss@mail.fr");
    }

    private ResultActions creer(String corps) throws Exception {
        return mockMvc.perform(post(URL).header("Authorization", admin())
                .contentType(MediaType.APPLICATION_JSON).content(corps));
    }

    private ResultActions modifier(Long id, String corps) throws Exception {
        return mockMvc.perform(put(URL + "/" + id).header("Authorization", admin())
                .contentType(MediaType.APPLICATION_JSON).content(corps));
    }

    private Evenement atelierAvecDeuxInscrits() {
        Evenement e = evenementRepository.save(new Evenement("Atelier VR", "Casques", TypeEvenement.ATELIER,
                JPO.withHour(10), JPO.withHour(11), "Salle 101", 12));
        inscriptionRepository.save(new Inscription(lea, e, LocalDateTime.now()));
        inscriptionRepository.save(new Inscription(tom, e, LocalDateTime.now()));
        return e;
    }

    @Test
    void creer_valide_201() throws Exception {
        creer(CORPS_VALIDE)
                .andExpect(status().isCreated())
                .andExpect(header().string("Location", startsWith("http")))
                .andExpect(header().string("Location", org.hamcrest.Matchers.containsString("/api/admin/evenements/")))
                .andExpect(jsonPath("$.id").isNumber())
                .andExpect(jsonPath("$.titre").value("Atelier VR"))
                .andExpect(jsonPath("$.type").value("ATELIER"))
                .andExpect(jsonPath("$.nombreInscrits").value(0))
                .andExpect(jsonPath("$.placesRestantes").value(12));
    }

    @Test
    void creer_capaciteIllimitee_placesRestantesNull() throws Exception {
        creer(corps("Accueil", "ACCUEIL", "2027-01-30T09:30:00", "2027-01-30T10:00:00", null))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.capaciteMax").doesNotExist())
                .andExpect(jsonPath("$.placesRestantes").doesNotExist());
    }

    @Test
    void creer_sansToken_401() throws Exception {
        mockMvc.perform(post(URL).contentType(MediaType.APPLICATION_JSON).content(CORPS_VALIDE))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void creer_tokenParticipant_403() throws Exception {
        mockMvc.perform(post(URL).header("Authorization", "Bearer " + tokenDe("lea@mail.fr"))
                        .contentType(MediaType.APPLICATION_JSON).content(CORPS_VALIDE))
                .andExpect(status().isForbidden());
    }

    @Test
    void creer_titreVide_400() throws Exception {
        creer(corps("  ", "ATELIER", "2027-01-30T10:00:00", "2027-01-30T11:00:00", "12"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.erreurs.titre").exists());
    }

    @Test
    void creer_typeInconnu_400() throws Exception {
        creer(corps("Atelier VR", "CONCERT", "2027-01-30T10:00:00", "2027-01-30T11:00:00", "12"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Corps de requête invalide"));
    }

    @Test
    void creer_datesInversees_400() throws Exception {
        creer(corps("Atelier VR", "ATELIER", "2027-01-30T11:00:00", "2027-01-30T10:00:00", "12"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.erreurs.datesCoherentes").value("La date de fin doit être après la date de début"));
    }

    @Test
    void creer_dateDebutManquante_400SurDateDebut() throws Exception {
        creer(corps("Atelier VR", "ATELIER", null, "2027-01-30T11:00:00", "12"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.erreurs.dateDebut").exists())
                .andExpect(jsonPath("$.erreurs.datesCoherentes").doesNotExist());
    }

    @Test
    void creer_descriptionDe2000Caracteres_201() throws Exception {
        String longue = "a".repeat(2000);
        creer(CORPS_VALIDE.replace("\"description\":\"Casques\"", "\"description\":\"" + longue + "\""))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.description").value(longue));
        evenementRepository.flush(); // force l'INSERT : la transaction de test ne commite jamais
    }

    @Test
    void creer_capaciteZero_400() throws Exception {
        creer(corps("Atelier VR", "ATELIER", "2027-01-30T10:00:00", "2027-01-30T11:00:00", "0"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.erreurs.capaciteMax").exists());
    }

    @Test
    void lister_trieParDateDebut() throws Exception {
        creer(corps("Visite", "VISITE", "2027-01-30T14:00:00", "2027-01-30T15:00:00", "20")).andExpect(status().isCreated());
        creer(corps("Accueil", "ACCUEIL", "2027-01-30T10:00:00", "2027-01-30T10:30:00", null)).andExpect(status().isCreated());

        mockMvc.perform(get(URL).header("Authorization", admin()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].titre").value("Accueil"))
                .andExpect(jsonPath("$[0].dateDebut", startsWith("2027-01-30T10:00")))
                .andExpect(jsonPath("$[1].titre").value("Visite"));
    }

    @Test
    void listerPublic_sansToken_200() throws Exception {
        evenementRepository.save(new Evenement("Accueil public", "Présentation du programme",
                TypeEvenement.ACCUEIL, JPO.withHour(9).withMinute(30), JPO.withHour(10), "Hall", 40));

        mockMvc.perform(get("/api/evenements"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].titre").value("Accueil public"))
                .andExpect(jsonPath("$[0].placesRestantes").value(40))
                .andExpect(jsonPath("$[0].inscrit").doesNotExist());
    }

    @Test
    void trouver_avecInscrits_compteEtPlacesRestantes() throws Exception {
        Evenement e = atelierAvecDeuxInscrits();

        mockMvc.perform(get(URL + "/" + e.getId()).header("Authorization", admin()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nombreInscrits").value(2))
                .andExpect(jsonPath("$.placesRestantes").value(10));
    }

    @Test
    void trouver_inexistant_404() throws Exception {
        mockMvc.perform(get(URL + "/999999").header("Authorization", admin()))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message").value("Atelier introuvable"));
    }

    @Test
    void modifier_valide_200() throws Exception {
        Evenement e = atelierAvecDeuxInscrits();

        modifier(e.getId(), corps("Démo VR", "DEMO", "2027-01-30T10:00:00", "2027-01-30T11:30:00", "15"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.titre").value("Démo VR"));

        mockMvc.perform(get(URL + "/" + e.getId()).header("Authorization", admin()))
                .andExpect(jsonPath("$.titre").value("Démo VR"))
                .andExpect(jsonPath("$.type").value("DEMO"))
                .andExpect(jsonPath("$.placesRestantes").value(13));
    }

    @Test
    void modifier_datesInversees_400() throws Exception {
        Evenement e = atelierAvecDeuxInscrits();

        modifier(e.getId(), corps("Atelier VR", "ATELIER", "2027-01-30T11:00:00", "2027-01-30T10:00:00", "12"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.erreurs.datesCoherentes").exists());
    }

    @Test
    void modifier_capaciteSousInscrits_409() throws Exception {
        Evenement e = atelierAvecDeuxInscrits();

        modifier(e.getId(), corps("Atelier VR", "ATELIER", "2027-01-30T10:00:00", "2027-01-30T11:00:00", "1"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value("La capacité ne peut pas être inférieure au nombre d'inscrits (2)"));

        assertEquals(12, evenementRepository.findById(e.getId()).orElseThrow().getCapaciteMax());
    }

    @Test
    void modifier_inexistant_404() throws Exception {
        modifier(999999L, CORPS_VALIDE).andExpect(status().isNotFound());
    }

    @Test
    void creer_location_pointeSurLAtelierCree() throws Exception {
        String location = creer(CORPS_VALIDE).andReturn().getResponse().getHeader("Location");
        mockMvc.perform(get(location).header("Authorization", admin()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.titre").value("Atelier VR"));
        org.hamcrest.MatcherAssert.assertThat(location, endsWith(
                String.valueOf(evenementRepository.findAll().get(0).getId())));
    }
}

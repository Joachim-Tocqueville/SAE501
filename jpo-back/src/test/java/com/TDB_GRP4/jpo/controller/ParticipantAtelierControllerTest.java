package com.TDB_GRP4.jpo.controller;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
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
class ParticipantAtelierControllerTest {

    /** Demain à minuit : les dates des tests restent dans le futur quel que soit le jour où ils tournent. */
    private static final LocalDateTime J = LocalDateTime.now().plusDays(1).withHour(0).withMinute(0).withSecond(0).withNano(0);
    private static final String URL = "/api/participant/evenements";

    @Autowired private MockMvc mockMvc;
    @Autowired private PasswordEncoder passwordEncoder;
    @Autowired private ParticipantRepository participantRepository;
    @Autowired private AdminRepository adminRepository;
    @Autowired private EvenementRepository evenementRepository;
    @Autowired private InscriptionRepository inscriptionRepository;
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

    private String bearer(String email) throws Exception {
        String json = mockMvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + email + "\",\"password\":\"motdepasse\"}"))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        return "Bearer " + json.replaceAll(".*\"token\"\\s*:\\s*\"([^\"]+)\".*", "$1");
    }

    private Evenement atelier(String titre, LocalDateTime debut, LocalDateTime fin, Integer capacite) {
        return evenementRepository.save(new Evenement(titre, "desc", TypeEvenement.ATELIER, debut, fin, "Salle 101", capacite));
    }

    private Evenement atelier(String titre, int heureDebut, Integer capacite) {
        return atelier(titre, J.withHour(heureDebut), J.withHour(heureDebut + 1), capacite);
    }

    private void inscrireEnBase(Participant p, Evenement e) {
        inscriptionRepository.save(new Inscription(p, e, LocalDateTime.now()));
    }

    private ResultActions inscrire(String email, Long id) throws Exception {
        return mockMvc.perform(post(URL + "/" + id + "/inscription").header("Authorization", bearer(email)));
    }

    private ResultActions desinscrire(String email, Long id) throws Exception {
        return mockMvc.perform(delete(URL + "/" + id + "/inscription").header("Authorization", bearer(email)));
    }

    @Test
    void lister_indiqueInscritEtPlaces() throws Exception {
        Evenement a = atelier("A", 10, 12);
        atelier("B", 14, 12);
        inscrireEnBase(lea, a);

        mockMvc.perform(get(URL).header("Authorization", bearer("lea@mail.fr")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].titre").value("A"))
                .andExpect(jsonPath("$[0].inscrit").value(true))
                .andExpect(jsonPath("$[0].placesRestantes").value(11))
                .andExpect(jsonPath("$[1].titre").value("B"))
                .andExpect(jsonPath("$[1].inscrit").value(false));
    }

    @Test
    void lister_sansToken_401() throws Exception {
        mockMvc.perform(get(URL)).andExpect(status().isUnauthorized());
    }

    @Test
    void lister_tokenAdmin_403() throws Exception {
        mockMvc.perform(get(URL).header("Authorization", bearer("boss@mail.fr"))).andExpect(status().isForbidden());
    }

    @Test
    void inscrire_valide_201() throws Exception {
        Evenement a = atelier("A", 10, 12);

        inscrire("lea@mail.fr", a.getId())
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(a.getId()))
                .andExpect(jsonPath("$.inscrit").value(true))
                .andExpect(jsonPath("$.nombreInscrits").value(1))
                .andExpect(jsonPath("$.placesRestantes").value(11));

        assertEquals(true, inscriptionRepository.existsByParticipantIdAndEvenementId(lea.getId(), a.getId()));
    }

    @Test
    void inscrire_inexistant_404() throws Exception {
        inscrire("lea@mail.fr", 999999L)
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message").value("Atelier introuvable"));
    }

    @Test
    void inscrire_dejaCommence_409() throws Exception {
        Evenement a = atelier("En cours", LocalDateTime.now().minusMinutes(10), LocalDateTime.now().plusMinutes(50), 12);

        inscrire("lea@mail.fr", a.getId())
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value("Cet atelier a déjà commencé"));
    }

    @Test
    void inscrire_dejaInscrit_409() throws Exception {
        Evenement a = atelier("A", 10, 12);
        inscrireEnBase(lea, a);

        inscrire("lea@mail.fr", a.getId())
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value("Vous êtes déjà inscrit à cet atelier"));
    }

    @Test
    void inscrire_complet_409() throws Exception {
        Evenement a = atelier("A", 10, 1);
        inscrireEnBase(tom, a);

        inscrire("lea@mail.fr", a.getId())
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value("Cet atelier est complet"));
    }

    @Test
    void inscrire_capaciteIllimitee_201() throws Exception {
        Evenement a = atelier("Accueil", 10, null);
        inscrireEnBase(tom, a);

        inscrire("lea@mail.fr", a.getId())
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.placesRestantes").doesNotExist());
    }

    @Test
    void inscrire_chevauchement_409() throws Exception {
        Evenement visite = atelier("Visite des locaux", J.withHour(10), J.withHour(11), 12);
        Evenement vr = atelier("Atelier VR", J.withHour(10).withMinute(30), J.withHour(11).withMinute(30), 12);
        inscrireEnBase(lea, visite);

        inscrire("lea@mail.fr", vr.getId())
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value(
                        "Cet atelier a lieu en même temps que « Visite des locaux », auquel vous êtes inscrit"));
    }

    @Test
    void inscrire_atelierBordABord_201() throws Exception {
        Evenement premier = atelier("Premier", 10, 12);
        Evenement second = atelier("Second", 11, 12);
        inscrireEnBase(lea, premier);

        inscrire("lea@mail.fr", second.getId()).andExpect(status().isCreated());
    }

    @Test
    void mesInscriptions_trieesParDebut() throws Exception {
        Evenement apresMidi = atelier("Après-midi", 14, 12);
        Evenement matin = atelier("Matin", 10, 12);
        atelier("Pas inscrite", 16, 12);
        inscrireEnBase(lea, apresMidi);
        inscrireEnBase(lea, matin);

        mockMvc.perform(get("/api/participant/inscriptions").header("Authorization", bearer("lea@mail.fr")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].titre").value("Matin"))
                .andExpect(jsonPath("$[1].titre").value("Après-midi"))
                .andExpect(jsonPath("$[0].inscrit").value(true))
                .andExpect(jsonPath("$[1].inscrit").value(true));
    }

    @Test
    void desinscrire_valide_204LibereLaPlace() throws Exception {
        Evenement a = atelier("A", 10, 12);
        inscrireEnBase(lea, a);

        desinscrire("lea@mail.fr", a.getId()).andExpect(status().isNoContent());

        assertEquals(0, inscriptionRepository.countByEvenementId(a.getId()));
    }

    @Test
    void desinscrire_nonInscrit_404() throws Exception {
        Evenement a = atelier("A", 10, 12);

        desinscrire("lea@mail.fr", a.getId())
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message").value("Vous n'êtes pas inscrit à cet atelier"));
    }

    @Test
    void desinscrire_dejaCommence_409() throws Exception {
        Evenement a = atelier("En cours", LocalDateTime.now().minusMinutes(10), LocalDateTime.now().plusMinutes(50), 12);
        inscrireEnBase(lea, a);

        desinscrire("lea@mail.fr", a.getId())
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value("Cet atelier a déjà commencé"));

        assertEquals(1, inscriptionRepository.countByEvenementId(a.getId()));
    }

    @Test
    void desinscrire_puisReinscrire_201() throws Exception {
        Evenement a = atelier("A", 10, 12);

        inscrire("lea@mail.fr", a.getId()).andExpect(status().isCreated());
        desinscrire("lea@mail.fr", a.getId()).andExpect(status().isNoContent());
        inscrire("lea@mail.fr", a.getId()).andExpect(status().isCreated());

        assertEquals(1, inscriptionRepository.countByEvenementId(a.getId()));
    }

    @Test
    void admin_reponsesSansChampInscrit() throws Exception {
        Evenement a = atelier("A", 10, 12);

        mockMvc.perform(get("/api/admin/evenements/" + a.getId()).header("Authorization", bearer("boss@mail.fr")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.inscrit").doesNotExist());
    }
}

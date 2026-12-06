package com.TDB_GRP4.jpo.dto;

import java.util.List;

import com.fasterxml.jackson.annotation.JsonInclude;

import com.TDB_GRP4.jpo.modele.Participant;

/** Ce que l'admin voit d'un participant (jamais le mot de passe ni le code de confirmation). */
public class ParticipantAdminDTO {

    private Long id;
    private String email;
    private String nom;
    private String prenom;
    private String raison;
    private Boolean verifier;
    private long nombreInscriptions;
    /** Ateliers où il est inscrit : seulement dans le détail d'un participant. */
    @JsonInclude(JsonInclude.Include.NON_NULL)
    private List<EvenementDTO> ateliers;

    public ParticipantAdminDTO() {
    }

    /** Pour la liste : le nombre d'inscriptions suffit. */
    public static ParticipantAdminDTO depuis(Participant p, long nombreInscriptions) {
        ParticipantAdminDTO dto = new ParticipantAdminDTO();
        dto.id = p.getId();
        dto.email = p.getEmail();
        dto.nom = p.getNom();
        dto.prenom = p.getPrenom();
        dto.raison = p.getRaison();
        dto.verifier = p.getVerifier();
        dto.nombreInscriptions = nombreInscriptions;
        return dto;
    }

    /** Pour le détail : avec la liste des ateliers. */
    public static ParticipantAdminDTO depuis(Participant p, List<EvenementDTO> ateliers) {
        ParticipantAdminDTO dto = depuis(p, ateliers.size());
        dto.ateliers = ateliers;
        return dto;
    }

    public Long getId() {
        return id;
    }

    public String getEmail() {
        return email;
    }

    public String getNom() {
        return nom;
    }

    public String getPrenom() {
        return prenom;
    }

    public String getRaison() {
        return raison;
    }

    public Boolean getVerifier() {
        return verifier;
    }

    public long getNombreInscriptions() {
        return nombreInscriptions;
    }

    public List<EvenementDTO> getAteliers() {
        return ateliers;
    }
}

package com.TDB_GRP4.jpo.dto;

/** Un inscrit à l'atelier, et s'il a confirmé sa présence. */
public class PresenceParticipantDTO {

    private Long participantId;
    private String nom;
    private String prenom;
    private String email;
    private boolean present;

    public PresenceParticipantDTO(Long participantId, String nom, String prenom, String email, boolean present) {
        this.participantId = participantId;
        this.nom = nom;
        this.prenom = prenom;
        this.email = email;
        this.present = present;
    }

    public Long getParticipantId() {
        return participantId;
    }

    public String getNom() {
        return nom;
    }

    public String getPrenom() {
        return prenom;
    }

    public String getEmail() {
        return email;
    }

    public boolean isPresent() {
        return present;
    }
}

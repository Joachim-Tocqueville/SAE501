package com.TDB_GRP4.jpo.dto;

import com.TDB_GRP4.jpo.modele.Participant;

/** Ce que l'API renvoie d'un participant (jamais le mot de passe ni le code de confirmation). */
public class ParticipantDTO {

    private Long id;
    private String email;
    private String nom;
    private String prenom;
    private String raison;
    private Boolean verifier;

    public ParticipantDTO() {
    }

    public ParticipantDTO(Long id, String email, String nom, String prenom, String raison, Boolean verifier) {
        this.id = id;
        this.email = email;
        this.nom = nom;
        this.prenom = prenom;
        this.raison = raison;
        this.verifier = verifier;
    }

    /** Copie les champs utiles de l'entité vers le DTO. */
    public static ParticipantDTO depuis(Participant p) {
        return new ParticipantDTO(p.getId(), p.getEmail(), p.getNom(), p.getPrenom(), p.getRaison(), p.getVerifier());
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getNom() {
        return nom;
    }

    public void setNom(String nom) {
        this.nom = nom;
    }

    public String getPrenom() {
        return prenom;
    }

    public void setPrenom(String prenom) {
        this.prenom = prenom;
    }

    public String getRaison() {
        return raison;
    }

    public void setRaison(String raison) {
        this.raison = raison;
    }

    public Boolean getVerifier() {
        return verifier;
    }

    public void setVerifier(Boolean verifier) {
        this.verifier = verifier;
    }
}

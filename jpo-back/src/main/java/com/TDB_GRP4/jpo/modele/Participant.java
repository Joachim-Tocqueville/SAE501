package com.TDB_GRP4.jpo.modele;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.OneToMany;

@Entity
public class Participant extends Personne {
    private String nom;
    private String prenom;
    private String raison;
    private Boolean present;
    private Boolean verifier;

    /** Code envoyé par mail pour confirmer le compte (null une fois confirmé). */
    @Column(unique = true)
    private String tokenConfirmation;

    /** Date après laquelle le code de confirmation n'est plus valable. */
    private LocalDateTime tokenExpiration;

    @OneToMany(mappedBy = "participant", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<Inscription> inscriptions = new ArrayList<>();

    /** Constructeur vide obligatoire pour JPA. */
    protected Participant() {
    }

    public Participant(String username, String password, String email, String nom, String prenom, String raison, Boolean present, Boolean verifier) {
        super(username, password, email);
        this.nom = nom;
        this.prenom = prenom;
        this.raison = raison;
        this.present = present;
        this.verifier = verifier;
    }

    /* public Inscription sInscrire(Evenement evenement) {
        return new Inscription(null, null, this, java.time.LocalDateTime.now());
    } */

    public void seDesinscrire(Evenement evenement) {
        System.out.println("Participant désinscrit avec succès");
    }

    public Retour envoyerRetour(String categorie, String texte) {
        Retour retour = new Retour(null, texte, java.time.LocalDateTime.now());
        retour.setParticipant(this);
        return retour;
    }

    public void repondre(OptionReponse option) {
        System.out.println("Réponse envoyée avec succès");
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

    public Boolean getPresent() {
        return present;
    }

    public void setPresent(Boolean present) {
        this.present = present;
    }

    public Boolean getVerifier() {
        return verifier;
    }

    public void setVerifier(Boolean verifier) {
        this.verifier = verifier;
    }

    public String getTokenConfirmation() {
        return tokenConfirmation;
    }

    public void setTokenConfirmation(String tokenConfirmation) {
        this.tokenConfirmation = tokenConfirmation;
    }

    public LocalDateTime getTokenExpiration() {
        return tokenExpiration;
    }

    public void setTokenExpiration(LocalDateTime tokenExpiration) {
        this.tokenExpiration = tokenExpiration;
    }

    public List<Inscription> getInscriptions() {
        return inscriptions;
    }

    public void setInscriptions(List<Inscription> inscriptions) {
        this.inscriptions = inscriptions;
    }
}

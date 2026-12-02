package com.TDB_GRP4.jpo.modele;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Inheritance;
import jakarta.persistence.InheritanceType;

/**
 * Classe mère des comptes (Participant, Admin).
 * Stratégie JOINED : une table "personne" + une table par sous-classe.
 */
@Entity
@Inheritance(strategy = InheritanceType.JOINED)
public class Personne {
    @Id
    @GeneratedValue(strategy = GenerationType.AUTO)
    private Long id;
    private String username;

    /** Contient le hash BCrypt du mot de passe, jamais le mot de passe en clair. */
    private String password;

    @Column(unique = true, nullable = false)
    private String email;

    /** Constructeur vide obligatoire pour JPA. */
    protected Personne() {
    }

    public Personne(String username, String password, String email) {
        this.username = username;
        this.password = password;
        setEmail(email);
    }

    /** @param nouveauHash le nouveau mot de passe déjà haché (BCrypt) */
    public void changerMotDePasse(String nouveauHash) {
        this.password = nouveauHash;
    }

    public Long getId() {
        return id;
    }

    public String getUsername() {
        return username;
    }

    public void setUsername(String username) {
        this.username = username;
    }

    public String getPassword() {
        return password;
    }

    public void setPassword(String password) {
        this.password = password;
    }

    public String getEmail() {
        return email;
    }

    /** L'email est stocké en minuscules et sans espaces autour pour éviter les doublons. */
    public void setEmail(String email) {
        this.email = email == null ? null : email.trim().toLowerCase();
    }
}

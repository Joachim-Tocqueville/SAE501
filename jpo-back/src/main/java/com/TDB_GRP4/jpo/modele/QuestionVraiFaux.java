package com.TDB_GRP4.jpo.modele;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;

/**
 * Une question du mini-jeu « Vrai ou faux » de la page d'accueil, modifiable depuis le dashboard.
 * Le code (ex. "parcoursup") relie la question aux réponses des visiteurs : il est fixé à la création
 * et ne change plus, même si l'affirmation est reformulée.
 */
@Entity
public class QuestionVraiFaux {
    @Id
    @GeneratedValue(strategy = GenerationType.AUTO)
    private Long id;

    @Column(nullable = false, unique = true, length = 40)
    private String code;

    @Column(nullable = false, length = 300)
    private String affirmation;

    /** true si l'affirmation est vraie. */
    @Column(nullable = false)
    private Boolean reponse;

    /** Petit texte affiché après la réponse du visiteur. */
    @Column(nullable = false, length = 600)
    private String explication;

    /** Une question masquée n'est plus proposée aux visiteurs mais garde ses statistiques. */
    @Column(nullable = false)
    private Boolean active;

    protected QuestionVraiFaux() {
    }

    public QuestionVraiFaux(String code, String affirmation, Boolean reponse, String explication, Boolean active) {
        this.code = code;
        this.affirmation = affirmation;
        this.reponse = reponse;
        this.explication = explication;
        this.active = active;
    }

    public void modifier(String affirmation, Boolean reponse, String explication, Boolean active) {
        this.affirmation = affirmation;
        this.reponse = reponse;
        this.explication = explication;
        this.active = active;
    }

    public Long getId() {
        return id;
    }

    public String getCode() {
        return code;
    }

    public String getAffirmation() {
        return affirmation;
    }

    public Boolean getReponse() {
        return reponse;
    }

    public String getExplication() {
        return explication;
    }

    public Boolean getActive() {
        return active;
    }
}

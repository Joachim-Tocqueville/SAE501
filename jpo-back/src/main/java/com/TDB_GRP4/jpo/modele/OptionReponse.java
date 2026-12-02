package com.TDB_GRP4.jpo.modele;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.ManyToOne;

@Entity
public class OptionReponse {
    @Id
    @GeneratedValue(strategy = GenerationType.AUTO)
    private Long id;
    private String libelle;
    private Boolean estCorrecte;

    @ManyToOne
    private Question question;

    /** Constructeur vide obligatoire pour JPA. */
    protected OptionReponse() {
    }

    public OptionReponse(Long id, String libelle, Boolean estCorrecte) {
        this.id = id;
        this.libelle = libelle;
        this.estCorrecte = estCorrecte;
    }

    public Boolean estBonneReponse() {
        return Boolean.TRUE.equals(this.estCorrecte);
    }

    public Long getId() {
        return id;
    }

    public String getLibelle() {
        return libelle;
    }

    public void setLibelle(String libelle) {
        this.libelle = libelle;
    }

    public Boolean getEstCorrecte() {
        return estCorrecte;
    }

    public void setEstCorrecte(Boolean estCorrecte) {
        this.estCorrecte = estCorrecte;
    }

    public Question getQuestion() {
        return question;
    }

    public void setQuestion(Question question) {
        this.question = question;
    }
}

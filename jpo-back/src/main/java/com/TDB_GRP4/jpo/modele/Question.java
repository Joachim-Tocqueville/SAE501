package com.TDB_GRP4.jpo.modele;

import java.util.ArrayList;
import java.util.List;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;

@Entity
public class Question {
    @Id
    @GeneratedValue(strategy = GenerationType.AUTO)
    private Long id;
    private String enonce;
    private Integer ordre;

    @ManyToOne
    private Quiz quiz;

    @OneToMany(mappedBy = "question", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<OptionReponse> options = new ArrayList<>();

    /** Constructeur vide obligatoire pour JPA. */
    protected Question() {
    }

    public Question(Long id, String enonce, Integer ordre) {
        this.id = id;
        this.enonce = enonce;
        this.ordre = ordre;
    }

    public void ajouterOption(OptionReponse option) {
        option.setQuestion(this);
        options.add(option);
    }

    public List<OptionReponse> getBonnesReponses() {
        return options.stream().filter(OptionReponse::estBonneReponse).toList();
    }

    public Long getId() {
        return id;
    }

    public String getEnonce() {
        return enonce;
    }

    public void setEnonce(String enonce) {
        this.enonce = enonce;
    }

    public Integer getOrdre() {
        return ordre;
    }

    public void setOrdre(Integer ordre) {
        this.ordre = ordre;
    }

    public Quiz getQuiz() {
        return quiz;
    }

    public void setQuiz(Quiz quiz) {
        this.quiz = quiz;
    }

    public List<OptionReponse> getOptions() {
        return options;
    }
}

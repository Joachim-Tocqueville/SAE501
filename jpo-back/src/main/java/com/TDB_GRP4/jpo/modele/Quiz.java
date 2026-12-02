package com.TDB_GRP4.jpo.modele;

import java.util.ArrayList;
import java.util.List;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.OneToMany;

@Entity
public class Quiz {
    @Id
    @GeneratedValue(strategy = GenerationType.AUTO)
    private Long id;
    private String titre;

    @OneToMany(mappedBy = "quiz", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<Question> questions = new ArrayList<>();

    /** Constructeur vide obligatoire pour JPA. */
    protected Quiz() {
    }

    public Quiz(Long id, String titre) {
        this.id = id;
        this.titre = titre;
    }

    public void ajouterQuestion(Question question) {
        question.setQuiz(this);
        questions.add(question);
    }

    public Integer nombreQuestions() {
        return questions.size();
    }

    public Integer calculerScore(Participant participant) {
        return 0;
    }

    public Long getId() {
        return id;
    }

    public String getTitre() {
        return titre;
    }

    public void setTitre(String titre) {
        this.titre = titre;
    }

    public List<Question> getQuestions() {
        return questions;
    }
}

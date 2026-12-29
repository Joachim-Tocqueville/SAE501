package com.TDB_GRP4.jpo.modele;

import java.time.LocalDateTime;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.Table;

/**
 * Une réponse au mini-jeu « Vrai ou faux » de la page d'accueil.
 * Anonyme : on ne garde que l'identifiant de la question (ex. "parcoursup") et si la réponse était juste.
 * Les questions sont définies côté front (src/content/vrai-faux.ts), pas en base.
 */
@Entity
@Table(indexes = @Index(columnList = "questionId"))
public class ReponseVraiFaux {
    @Id
    @GeneratedValue(strategy = GenerationType.AUTO)
    private Long id;

    @Column(nullable = false, length = 40)
    private String questionId;

    @Column(nullable = false)
    private Boolean correcte;

    @Column(nullable = false)
    private LocalDateTime dateReponse;

    protected ReponseVraiFaux() {
    }

    public ReponseVraiFaux(String questionId, Boolean correcte, LocalDateTime dateReponse) {
        this.questionId = questionId;
        this.correcte = correcte;
        this.dateReponse = dateReponse;
    }

    public Long getId() {
        return id;
    }

    public String getQuestionId() {
        return questionId;
    }

    public Boolean getCorrecte() {
        return correcte;
    }

    public LocalDateTime getDateReponse() {
        return dateReponse;
    }
}

package com.TDB_GRP4.jpo.modele;

import java.time.LocalDateTime;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.Table;

/** Score d'une partie du jeu de plateforme « Les couloirs de l'IUT » (pseudo libre, sans compte). */
@Entity
@Table(indexes = @Index(columnList = "dateScore"))
public class ScoreJeu {
    @Id
    @GeneratedValue(strategy = GenerationType.AUTO)
    private Long id;

    @Column(nullable = false, length = 20)
    private String pseudo;

    @Column(nullable = false)
    private Integer score;

    @Column(nullable = false)
    private LocalDateTime dateScore;

    protected ScoreJeu() {
    }

    public ScoreJeu(String pseudo, Integer score, LocalDateTime dateScore) {
        this.pseudo = pseudo;
        this.score = score;
        this.dateScore = dateScore;
    }

    public Long getId() {
        return id;
    }

    public String getPseudo() {
        return pseudo;
    }

    public Integer getScore() {
        return score;
    }

    public LocalDateTime getDateScore() {
        return dateScore;
    }
}

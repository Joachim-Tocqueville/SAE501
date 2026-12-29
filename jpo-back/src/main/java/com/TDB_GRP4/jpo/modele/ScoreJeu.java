package com.TDB_GRP4.jpo.modele;

import java.time.LocalDateTime;

import org.hibernate.annotations.ColumnDefault;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.Table;

/** Score d'une partie d'un des mini-jeux du site (pseudo libre, sans compte). */
@Entity
@Table(indexes = @Index(columnList = "dateScore"))
public class ScoreJeu {

    /** « Les couloirs de l'IUT » : le jeu de plateforme. */
    public static final String COULOIRS = "couloirs";
    /** La chasse aux bugs de la salle 317. */
    public static final String CHASSE_317 = "chasse-317";

    @Id
    @GeneratedValue(strategy = GenerationType.AUTO)
    private Long id;

    @Column(nullable = false, length = 20)
    private String pseudo;

    @Column(nullable = false)
    private Integer score;

    @Column(nullable = false)
    private LocalDateTime dateScore;

    /** Jeu concerné. Les scores enregistrés avant l'ajout de cette colonne vont au jeu des couloirs. */
    @Column(nullable = false, length = 20)
    @ColumnDefault("'couloirs'")
    private String jeu = COULOIRS;

    protected ScoreJeu() {
    }

    public ScoreJeu(String pseudo, Integer score, LocalDateTime dateScore) {
        this.pseudo = pseudo;
        this.score = score;
        this.dateScore = dateScore;
    }

    public ScoreJeu(String pseudo, Integer score, LocalDateTime dateScore, String jeu) {
        this(pseudo, score, dateScore);
        this.jeu = jeu;
    }

    public String getJeu() {
        return jeu;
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

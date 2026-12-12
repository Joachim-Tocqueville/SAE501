package com.TDB_GRP4.jpo.dto;

/** Une ligne du classement du jeu : seulement le pseudo et le score. */
public class ScoreDTO {

    private String pseudo;
    private int score;

    public ScoreDTO() {
    }

    public ScoreDTO(String pseudo, int score) {
        this.pseudo = pseudo;
        this.score = score;
    }

    public String getPseudo() {
        return pseudo;
    }

    public int getScore() {
        return score;
    }
}

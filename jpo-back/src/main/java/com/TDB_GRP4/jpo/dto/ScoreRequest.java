package com.TDB_GRP4.jpo.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** Score envoyé à la fin d'une partie du jeu de plateforme. */
public class ScoreRequest {

    /** Lettres (accents compris), chiffres, espaces et - _ . ' uniquement. */
    @NotBlank(message = "Le pseudo est obligatoire")
    @Size(max = 20, message = "Le pseudo ne doit pas dépasser 20 caractères")
    @Pattern(regexp = "[\\p{L}\\p{N} _.'-]+", message = "Le pseudo contient des caractères non autorisés")
    private String pseudo;

    /** Une partie parfaite rapporte environ 6 000 points : au-delà, le score est forcément truqué. */
    @NotNull(message = "Le score est obligatoire")
    @Min(value = 0, message = "Le score ne peut pas être négatif")
    @Max(value = 10000, message = "Score impossible")
    private Integer score;

    public ScoreRequest() {
    }

    public String getPseudo() {
        return pseudo;
    }

    /** Les espaces autour du pseudo sont retirés, ceux à l'intérieur réduits à un seul. */
    public void setPseudo(String pseudo) {
        this.pseudo = pseudo == null ? null : pseudo.trim().replaceAll("\\s+", " ");
    }

    public Integer getScore() {
        return score;
    }

    public void setScore(Integer score) {
        this.score = score;
    }
}

package com.TDB_GRP4.jpo.dto;

import com.TDB_GRP4.jpo.modele.ScoreJeu;
import com.fasterxml.jackson.annotation.JsonIgnore;

import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** Score envoyé à la fin d'une partie d'un mini-jeu. */
public class ScoreRequest {

    /** Couloirs : une partie parfaite rapporte environ 6 000 points. Au-delà, le score est forcément truqué. */
    private static final int MAX_COULOIRS = 10_000;
    /** Salle 317 : 60 secondes, jusqu'à 500 points par bug et 2 500 par bug doré avec le combo x5. */
    private static final int MAX_CHASSE_317 = 50_000;

    /** Lettres (accents compris), chiffres, espaces et - _ . ' uniquement. */
    @NotBlank(message = "Le pseudo est obligatoire")
    @Size(max = 20, message = "Le pseudo ne doit pas dépasser 20 caractères")
    @Pattern(regexp = "[\\p{L}\\p{N} _.'-]+", message = "Le pseudo contient des caractères non autorisés")
    private String pseudo;

    @NotNull(message = "Le score est obligatoire")
    @Min(value = 0, message = "Le score ne peut pas être négatif")
    private Integer score;

    /** Facultatif : sans précision, c'est le jeu des couloirs. */
    @NotNull(message = "Le jeu est obligatoire")
    @Pattern(regexp = ScoreJeu.COULOIRS + "|" + ScoreJeu.CHASSE_317, message = "Jeu inconnu")
    private String jeu = ScoreJeu.COULOIRS;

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

    public String getJeu() {
        return jeu;
    }

    public void setJeu(String jeu) {
        this.jeu = jeu;
    }

    /** Le maximum dépend du jeu (un score absent est déjà signalé par @NotNull). */
    @JsonIgnore
    @AssertTrue(message = "Score impossible")
    public boolean isScorePossible() {
        int maximum = ScoreJeu.CHASSE_317.equals(jeu) ? MAX_CHASSE_317 : MAX_COULOIRS;
        return score == null || score <= maximum;
    }
}

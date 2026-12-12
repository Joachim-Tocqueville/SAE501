package com.TDB_GRP4.jpo.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** Réponse envoyée par le front à chaque question du « Vrai ou faux ». */
public class ReponseVraiFauxRequest {

    @NotBlank(message = "L'identifiant de la question est obligatoire")
    @Size(max = 40, message = "L'identifiant de la question ne doit pas dépasser 40 caractères")
    @Pattern(regexp = "[a-z0-9-]+", message = "L'identifiant de la question n'est pas valide")
    private String questionId;

    @NotNull(message = "Il faut préciser si la réponse est correcte")
    private Boolean correcte;

    public ReponseVraiFauxRequest() {
    }

    public String getQuestionId() {
        return questionId;
    }

    public void setQuestionId(String questionId) {
        this.questionId = questionId;
    }

    public Boolean getCorrecte() {
        return correcte;
    }

    public void setCorrecte(Boolean correcte) {
        this.correcte = correcte;
    }
}

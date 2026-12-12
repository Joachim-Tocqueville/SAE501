package com.TDB_GRP4.jpo.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** Création ou modification d'une question du « Vrai ou faux » depuis le dashboard. */
public class QuestionVraiFauxRequest {

    @NotBlank(message = "L'affirmation est obligatoire")
    @Size(max = 300, message = "L'affirmation ne doit pas dépasser 300 caractères")
    private String affirmation;

    @NotNull(message = "Il faut préciser si l'affirmation est vraie ou fausse")
    private Boolean reponse;

    @NotBlank(message = "L'explication est obligatoire")
    @Size(max = 600, message = "L'explication ne doit pas dépasser 600 caractères")
    private String explication;

    /** Facultatif : une nouvelle question est active par défaut. */
    private Boolean active;

    public QuestionVraiFauxRequest() {
    }

    public String getAffirmation() {
        return affirmation;
    }

    public void setAffirmation(String affirmation) {
        this.affirmation = affirmation == null ? null : affirmation.trim();
    }

    public Boolean getReponse() {
        return reponse;
    }

    public void setReponse(Boolean reponse) {
        this.reponse = reponse;
    }

    public String getExplication() {
        return explication;
    }

    public void setExplication(String explication) {
        this.explication = explication == null ? null : explication.trim();
    }

    public Boolean getActive() {
        return active;
    }

    public void setActive(Boolean active) {
        this.active = active;
    }
}

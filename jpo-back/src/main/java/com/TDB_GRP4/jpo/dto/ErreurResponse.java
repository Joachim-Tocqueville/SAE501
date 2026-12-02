package com.TDB_GRP4.jpo.dto;

import java.util.Map;

import com.fasterxml.jackson.annotation.JsonInclude;

/** Format commun de toutes les erreurs renvoyées par l'API. */
@JsonInclude(JsonInclude.Include.NON_NULL)
public class ErreurResponse {

    private int status;
    private String message;

    /** Détail par champ pour les erreurs de validation (null sinon). */
    private Map<String, String> erreurs;

    public ErreurResponse() {
    }

    public ErreurResponse(int status, String message, Map<String, String> erreurs) {
        this.status = status;
        this.message = message;
        this.erreurs = erreurs;
    }

    public int getStatus() {
        return status;
    }

    public void setStatus(int status) {
        this.status = status;
    }

    public String getMessage() {
        return message;
    }

    public void setMessage(String message) {
        this.message = message;
    }

    public Map<String, String> getErreurs() {
        return erreurs;
    }

    public void setErreurs(Map<String, String> erreurs) {
        this.erreurs = erreurs;
    }
}

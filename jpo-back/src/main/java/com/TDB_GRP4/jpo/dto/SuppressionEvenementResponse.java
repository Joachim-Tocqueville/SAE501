package com.TDB_GRP4.jpo.dto;

/**
 * Réponse à la suppression d'un atelier : combien d'inscrits ont reçu le mail d'annulation,
 * et combien n'ont pas pu être prévenus (envoi échoué, à contacter autrement).
 */
public class SuppressionEvenementResponse {

    private String message;
    private int inscritsPrevenus;
    private int inscritsNonPrevenus;

    public SuppressionEvenementResponse() {
    }

    public SuppressionEvenementResponse(String message, int inscritsPrevenus, int inscritsNonPrevenus) {
        this.message = message;
        this.inscritsPrevenus = inscritsPrevenus;
        this.inscritsNonPrevenus = inscritsNonPrevenus;
    }

    public String getMessage() {
        return message;
    }

    public int getInscritsPrevenus() {
        return inscritsPrevenus;
    }

    public int getInscritsNonPrevenus() {
        return inscritsNonPrevenus;
    }
}

package com.TDB_GRP4.jpo.exception;

/** Inscription à un atelier refusée (409) : déjà commencé, déjà inscrit, complet ou horaires en conflit. */
public class InscriptionRefuseeException extends RuntimeException {

    public InscriptionRefuseeException(String message) {
        super(message);
    }

    public static InscriptionRefuseeException dejaCommence() {
        return new InscriptionRefuseeException("Cet atelier a déjà commencé");
    }

    public static InscriptionRefuseeException dejaInscrit() {
        return new InscriptionRefuseeException("Vous êtes déjà inscrit à cet atelier");
    }

    public static InscriptionRefuseeException complet() {
        return new InscriptionRefuseeException("Cet atelier est complet");
    }

    public static InscriptionRefuseeException chevauchement(String titre) {
        return new InscriptionRefuseeException(
                "Cet atelier a lieu en même temps que « " + titre + " », auquel vous êtes inscrit");
    }
}

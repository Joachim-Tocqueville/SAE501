package com.TDB_GRP4.jpo.exception;

/** Présence ou avis refusé (409) : hors du créneau, pas inscrit, ou présence pas encore confirmée. */
public class PresenceRefuseeException extends RuntimeException {

    public PresenceRefuseeException(String message) {
        super(message);
    }

    public static PresenceRefuseeException pasCommence() {
        return new PresenceRefuseeException("Cet atelier n'a pas encore commencé");
    }

    public static PresenceRefuseeException termine() {
        return new PresenceRefuseeException("Cet atelier est terminé, la présence ne peut plus être confirmée");
    }

    public static PresenceRefuseeException nonInscrit() {
        return new PresenceRefuseeException("Vous n'êtes pas inscrit à cet atelier");
    }

    public static PresenceRefuseeException presenceNonConfirmee() {
        return new PresenceRefuseeException("Confirmez d'abord votre présence en scannant le QR code de l'atelier");
    }
}

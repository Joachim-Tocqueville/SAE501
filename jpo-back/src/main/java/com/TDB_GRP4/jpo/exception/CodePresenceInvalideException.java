package com.TDB_GRP4.jpo.exception;

/** Le code envoyé ne correspond pas au QR code de l'atelier (403). */
public class CodePresenceInvalideException extends RuntimeException {

    public CodePresenceInvalideException() {
        super("QR code invalide pour cet atelier");
    }
}

package com.TDB_GRP4.jpo.exception;

public class CompteNonConfirmeException extends RuntimeException {

    public CompteNonConfirmeException() {
        super("Votre compte n'est pas encore confirmé. Vérifiez vos mails.");
    }
}

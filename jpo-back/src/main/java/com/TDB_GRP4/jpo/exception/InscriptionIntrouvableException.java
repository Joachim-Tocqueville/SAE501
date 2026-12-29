package com.TDB_GRP4.jpo.exception;

public class InscriptionIntrouvableException extends RuntimeException {

    public InscriptionIntrouvableException() {
        super("Vous n'êtes pas inscrit à cet atelier");
    }
}

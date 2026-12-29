package com.TDB_GRP4.jpo.exception;

/** Token encore valide mais le compte n'existe plus (supprimé entre-temps) : il faut se reconnecter. */
public class CompteIntrouvableException extends RuntimeException {

    public CompteIntrouvableException() {
        super("Compte introuvable, veuillez vous reconnecter");
    }
}

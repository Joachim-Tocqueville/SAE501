package com.TDB_GRP4.jpo.exception;

/** Levée quand l'admin baisse la capacité d'un atelier en dessous du nombre d'inscrits. */
public class CapaciteInsuffisanteException extends RuntimeException {

    public CapaciteInsuffisanteException(long nombreInscrits) {
        super("La capacité ne peut pas être inférieure au nombre d'inscrits (" + nombreInscrits + ")");
    }
}

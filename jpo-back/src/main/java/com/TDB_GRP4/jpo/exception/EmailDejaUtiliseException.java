package com.TDB_GRP4.jpo.exception;

public class EmailDejaUtiliseException extends RuntimeException {

    public EmailDejaUtiliseException() {
        super("Un compte existe déjà avec cet email");
    }
}

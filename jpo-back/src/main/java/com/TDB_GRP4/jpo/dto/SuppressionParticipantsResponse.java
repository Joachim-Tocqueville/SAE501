package com.TDB_GRP4.jpo.dto;

/** Nombre de participants réellement supprimés. */
public class SuppressionParticipantsResponse {

    private int supprimes;

    public SuppressionParticipantsResponse() {
    }

    public SuppressionParticipantsResponse(int supprimes) {
        this.supprimes = supprimes;
    }

    public int getSupprimes() {
        return supprimes;
    }
}

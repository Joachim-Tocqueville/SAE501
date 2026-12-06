package com.TDB_GRP4.jpo.dto;

import java.util.List;

import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;

/** Identifiants des participants à supprimer (cochés un par un ou via « Tout sélectionner »). */
public class SuppressionParticipantsRequest {

    @NotEmpty(message = "La liste des participants à supprimer est vide")
    private List<@NotNull Long> ids;

    public SuppressionParticipantsRequest() {
    }

    public List<Long> getIds() {
        return ids;
    }

    public void setIds(List<Long> ids) {
        this.ids = ids;
    }
}

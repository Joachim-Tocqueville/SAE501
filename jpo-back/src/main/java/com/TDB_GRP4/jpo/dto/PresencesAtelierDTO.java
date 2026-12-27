package com.TDB_GRP4.jpo.dto;

import java.util.List;

/** Présences d'un atelier pour les professeurs : totaux et liste des inscrits. */
public class PresencesAtelierDTO {

    private Long evenementId;
    private String titre;
    private long inscrits;
    private long presents;
    private List<PresenceParticipantDTO> participants;

    public PresencesAtelierDTO(Long evenementId, String titre, long inscrits, long presents,
                               List<PresenceParticipantDTO> participants) {
        this.evenementId = evenementId;
        this.titre = titre;
        this.inscrits = inscrits;
        this.presents = presents;
        this.participants = participants;
    }

    public Long getEvenementId() {
        return evenementId;
    }

    public String getTitre() {
        return titre;
    }

    public long getInscrits() {
        return inscrits;
    }

    public long getPresents() {
        return presents;
    }

    public List<PresenceParticipantDTO> getParticipants() {
        return participants;
    }
}

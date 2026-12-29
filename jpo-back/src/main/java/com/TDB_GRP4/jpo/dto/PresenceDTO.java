package com.TDB_GRP4.jpo.dto;

import com.fasterxml.jackson.annotation.JsonInclude;

/** Ce que voit le participant après avoir scanné le QR code : l'atelier, sa présence et son avis s'il en a laissé un. */
@JsonInclude(JsonInclude.Include.NON_NULL)
public class PresenceDTO {

    private Long evenementId;
    private String titre;
    private boolean present;
    private String avis;

    public PresenceDTO(Long evenementId, String titre, boolean present, String avis) {
        this.evenementId = evenementId;
        this.titre = titre;
        this.present = present;
        this.avis = avis;
    }

    public Long getEvenementId() {
        return evenementId;
    }

    public String getTitre() {
        return titre;
    }

    public boolean isPresent() {
        return present;
    }

    public String getAvis() {
        return avis;
    }
}

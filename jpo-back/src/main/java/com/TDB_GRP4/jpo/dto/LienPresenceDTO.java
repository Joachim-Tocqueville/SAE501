package com.TDB_GRP4.jpo.dto;

/** Lien encodé dans le QR code d'un atelier. */
public class LienPresenceDTO {

    private String lien;

    public LienPresenceDTO(String lien) {
        this.lien = lien;
    }

    public String getLien() {
        return lien;
    }
}

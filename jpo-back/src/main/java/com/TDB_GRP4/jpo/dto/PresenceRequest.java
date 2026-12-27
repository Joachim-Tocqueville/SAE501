package com.TDB_GRP4.jpo.dto;

import jakarta.validation.constraints.NotBlank;

/** Code lu dans le QR code de l'atelier. */
public class PresenceRequest {

    @NotBlank(message = "Le code est obligatoire")
    private String code;

    public PresenceRequest() {
    }

    public String getCode() {
        return code;
    }

    public void setCode(String code) {
        this.code = code;
    }
}

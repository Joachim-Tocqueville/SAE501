package com.TDB_GRP4.jpo.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** Avis laissé par le participant sur un atelier. */
public class AvisRequest {

    @NotBlank(message = "L'avis ne peut pas être vide")
    @Size(max = 2000, message = "L'avis ne doit pas dépasser 2000 caractères")
    private String contenu;

    public AvisRequest() {
    }

    public String getContenu() {
        return contenu;
    }

    public void setContenu(String contenu) {
        this.contenu = contenu;
    }
}

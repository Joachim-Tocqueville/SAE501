package com.TDB_GRP4.jpo.dto;

import java.time.LocalDateTime;

/** Un avis sur un atelier, vu par les professeurs. */
public class AvisAdminDTO {

    private Long id;
    private String contenu;
    private LocalDateTime date;
    private String nom;
    private String prenom;

    public AvisAdminDTO(Long id, String contenu, LocalDateTime date, String nom, String prenom) {
        this.id = id;
        this.contenu = contenu;
        this.date = date;
        this.nom = nom;
        this.prenom = prenom;
    }

    public Long getId() {
        return id;
    }

    public String getContenu() {
        return contenu;
    }

    public LocalDateTime getDate() {
        return date;
    }

    public String getNom() {
        return nom;
    }

    public String getPrenom() {
        return prenom;
    }
}

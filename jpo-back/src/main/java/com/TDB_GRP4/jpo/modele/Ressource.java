package com.TDB_GRP4.jpo.modele;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.ManyToOne;

@Entity
public class Ressource {
    @Id
    @GeneratedValue(strategy = GenerationType.AUTO)
    private Long id;
    private String titre;
    private String type;
    private String url;

    @ManyToOne
    private Evenement evenement;

    /** Constructeur vide obligatoire pour JPA. */
    protected Ressource() {
    }

    public Ressource(Long id, String titre, String type, String url) {
        this.id = id;
        this.titre = titre;
        this.type = type;
        this.url = url;
    }

    public void modifierRessource(String titre, String type, String url) {
        this.titre = titre;
        this.type = type;
        this.url = url;
    }

    public void supprimerRessource() {
        System.out.println("Ressource supprimé avec succès");
    }

    public Long getId() {
        return id;
    }

    public String getTitre() {
        return titre;
    }

    public void setTitre(String titre) {
        this.titre = titre;
    }

    public String getType() {
        return type;
    }

    public void setType(String type) {
        this.type = type;
    }

    public String getUrl() {
        return url;
    }

    public void setUrl(String url) {
        this.url = url;
    }

    public Evenement getEvenement() {
        return evenement;
    }

    public void setEvenement(Evenement evenement) {
        this.evenement = evenement;
    }
}

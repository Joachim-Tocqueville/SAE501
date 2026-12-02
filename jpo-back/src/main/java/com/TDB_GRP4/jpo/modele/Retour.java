package com.TDB_GRP4.jpo.modele;

import java.time.LocalDateTime;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.ManyToOne;

@Entity
public class Retour {
    @Id
    @GeneratedValue(strategy = GenerationType.AUTO)
    private Long id;
    private String contenu;
    private LocalDateTime date;

    @ManyToOne
    private Participant participant;

    /** Constructeur vide obligatoire pour JPA. */
    protected Retour() {
    }

    public Retour(Long id, String contenu, LocalDateTime date) {
        this.id = id;
        this.contenu = contenu;
        this.date = date;
    }

    public void modifier(String contenu) {
        this.contenu = contenu;
    }

    public void supprimer() {
        System.out.println("Retour supprimé avec succès");
    }

    public Long getId() {
        return id;
    }

    public String getContenu() {
        return contenu;
    }

    public void setContenu(String contenu) {
        this.contenu = contenu;
    }

    public LocalDateTime getDate() {
        return date;
    }

    public void setDate(LocalDateTime date) {
        this.date = date;
    }

    public Participant getParticipant() {
        return participant;
    }

    public void setParticipant(Participant participant) {
        this.participant = participant;
    }
}

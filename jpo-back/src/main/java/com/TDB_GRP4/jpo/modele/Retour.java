package com.TDB_GRP4.jpo.modele;

import java.time.LocalDateTime;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

/** Avis d'un participant, sur un atelier (un seul avis par participant et par atelier). */
@Entity
@Table(uniqueConstraints = @UniqueConstraint(columnNames = {"participant_id", "evenement_id"}))
public class Retour {
    @Id
    @GeneratedValue(strategy = GenerationType.AUTO)
    private Long id;
    @Column(length = 2000)
    private String contenu;
    private LocalDateTime date;

    @ManyToOne
    private Participant participant;

    @ManyToOne
    private Evenement evenement;

    protected Retour() {
    }

    public Retour(Long id, String contenu, LocalDateTime date) {
        this.id = id;
        this.contenu = contenu;
        this.date = date;
    }

    /** Avis d'un participant sur un atelier. */
    public Retour(Participant participant, Evenement evenement, String contenu, LocalDateTime date) {
        this.participant = participant;
        this.evenement = evenement;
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

    public Evenement getEvenement() {
        return evenement;
    }

    public void setEvenement(Evenement evenement) {
        this.evenement = evenement;
    }
}

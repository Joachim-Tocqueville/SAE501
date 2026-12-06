package com.TDB_GRP4.jpo.modele;

import java.time.LocalDateTime;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

/** Un participant ne peut être inscrit qu'une fois au même événement (contrainte en base). */
@Entity
@Table(uniqueConstraints = @UniqueConstraint(columnNames = {"participant_id", "evenement_id"}))
public class Inscription {
    @Id
    @GeneratedValue(strategy = GenerationType.AUTO)
    private Long id;
    private Boolean present;
    private LocalDateTime date;

    @ManyToOne(optional = false)
    private Participant participant;

    @ManyToOne(optional = false)
    private Evenement evenement;

    protected Inscription() {
    }

    public Inscription(Long id, Boolean present, LocalDateTime date) {
        this.id = id;
        this.present = present;
        this.date = date;
    }

    /** Inscrit un participant à un événement (non présent par défaut). */
    public Inscription(Participant participant, Evenement evenement, LocalDateTime date) {
        this.participant = participant;
        this.evenement = evenement;
        this.date = date;
        this.present = false;
    }

    public void confirmer() {
        System.out.println("Inscription confirmée avec succès");
    }

    public void annuler() {
        System.out.println("Inscription annulée avec succès");
    }

    public Long getId() {
        return id;
    }

    public Boolean getPresent() {
        return present;
    }

    public void setPresent(Boolean present) {
        this.present = present;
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

package com.TDB_GRP4.jpo.modele;

import java.time.LocalDateTime;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.ManyToOne;

@Entity
public class ReponseParticipant {
    @Id
    @GeneratedValue(strategy = GenerationType.AUTO)
    private Long id;
    private LocalDateTime dateReponse;

    @ManyToOne
    private Participant participant;

    @ManyToOne
    private OptionReponse option;

    /** Constructeur vide obligatoire pour JPA. */
    protected ReponseParticipant() {
    }

    public ReponseParticipant(Long id, LocalDateTime dateReponse) {
        this.id = id;
        this.dateReponse = dateReponse;
    }

    public Long getId() {
        return id;
    }

    public LocalDateTime getDateReponse() {
        return dateReponse;
    }

    public void setDateReponse(LocalDateTime dateReponse) {
        this.dateReponse = dateReponse;
    }

    public Participant getParticipant() {
        return participant;
    }

    public void setParticipant(Participant participant) {
        this.participant = participant;
    }

    public OptionReponse getOption() {
        return option;
    }

    public void setOption(OptionReponse option) {
        this.option = option;
    }
}

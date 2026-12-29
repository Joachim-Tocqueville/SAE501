package com.TDB_GRP4.jpo.dto;

import java.time.LocalDateTime;

import com.TDB_GRP4.jpo.modele.TypeEvenement;

import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

/** Données envoyées par l'admin pour créer ou modifier un atelier. */
public class EvenementRequest {

    @NotBlank(message = "Le titre est obligatoire")
    @Size(max = 150, message = "Le titre ne doit pas dépasser 150 caractères")
    private String titre;

    @Size(max = 2000, message = "La description ne doit pas dépasser 2000 caractères")
    private String description;

    @NotNull(message = "Le type est obligatoire")
    private TypeEvenement type;

    @NotNull(message = "La date de début est obligatoire")
    private LocalDateTime dateDebut;

    @NotNull(message = "La date de fin est obligatoire")
    private LocalDateTime dateFin;

    @Size(max = 150, message = "Le lieu ne doit pas dépasser 150 caractères")
    private String lieu;

    /** Vide = capacité illimitée. */
    @Positive(message = "La capacité doit être positive")
    private Integer capaciteMax;

    public EvenementRequest() {
    }

    /** Vérifiée seulement si les deux dates sont remplies (sinon @NotNull s'en charge). */
    @AssertTrue(message = "La date de fin doit être après la date de début")
    public boolean isDatesCoherentes() {
        return dateDebut == null || dateFin == null || dateFin.isAfter(dateDebut);
    }

    public String getTitre() {
        return titre;
    }

    public void setTitre(String titre) {
        this.titre = titre;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public TypeEvenement getType() {
        return type;
    }

    public void setType(TypeEvenement type) {
        this.type = type;
    }

    public LocalDateTime getDateDebut() {
        return dateDebut;
    }

    public void setDateDebut(LocalDateTime dateDebut) {
        this.dateDebut = dateDebut;
    }

    public LocalDateTime getDateFin() {
        return dateFin;
    }

    public void setDateFin(LocalDateTime dateFin) {
        this.dateFin = dateFin;
    }

    public String getLieu() {
        return lieu;
    }

    public void setLieu(String lieu) {
        this.lieu = lieu;
    }

    public Integer getCapaciteMax() {
        return capaciteMax;
    }

    public void setCapaciteMax(Integer capaciteMax) {
        this.capaciteMax = capaciteMax;
    }
}

package com.TDB_GRP4.jpo.dto;

import java.time.LocalDateTime;

import com.fasterxml.jackson.annotation.JsonInclude;

import com.TDB_GRP4.jpo.modele.Evenement;
import com.TDB_GRP4.jpo.modele.TypeEvenement;

/** Ce que l'API renvoie d'un atelier, avec son nombre d'inscrits et ses places restantes. */
public class EvenementDTO {

    private Long id;
    private String titre;
    private String description;
    private TypeEvenement type;
    private LocalDateTime dateDebut;
    private LocalDateTime dateFin;
    private String lieu;
    private Integer capaciteMax;
    private long nombreInscrits;
    /** null si la capacité est illimitée. */
    private Integer placesRestantes;
    /** Le participant connecté est-il inscrit ? Absent des réponses admin. */
    @JsonInclude(JsonInclude.Include.NON_NULL)
    private Boolean inscrit;

    public EvenementDTO() {
    }

    /** Copie les champs de l'entité ; le nombre d'inscrits est compté en base par l'appelant. */
    public static EvenementDTO depuis(Evenement e, long nombreInscrits) {
        EvenementDTO dto = new EvenementDTO();
        dto.id = e.getId();
        dto.titre = e.getTitre();
        dto.description = e.getDescription();
        dto.type = e.getType();
        dto.dateDebut = e.getDateDebut();
        dto.dateFin = e.getDateFin();
        dto.lieu = e.getLieu();
        dto.capaciteMax = e.getCapaciteMax();
        dto.nombreInscrits = nombreInscrits;
        dto.placesRestantes = e.getCapaciteMax() == null
                ? null
                : (int) Math.max(0, e.getCapaciteMax() - nombreInscrits);
        return dto;
    }

    /** Version participant : indique en plus s'il est inscrit à cet atelier. */
    public static EvenementDTO depuis(Evenement e, long nombreInscrits, boolean inscrit) {
        EvenementDTO dto = depuis(e, nombreInscrits);
        dto.inscrit = inscrit;
        return dto;
    }

    public Long getId() {
        return id;
    }

    public String getTitre() {
        return titre;
    }

    public String getDescription() {
        return description;
    }

    public TypeEvenement getType() {
        return type;
    }

    public LocalDateTime getDateDebut() {
        return dateDebut;
    }

    public LocalDateTime getDateFin() {
        return dateFin;
    }

    public String getLieu() {
        return lieu;
    }

    public Integer getCapaciteMax() {
        return capaciteMax;
    }

    public long getNombreInscrits() {
        return nombreInscrits;
    }

    public Integer getPlacesRestantes() {
        return placesRestantes;
    }

    public Boolean getInscrit() {
        return inscrit;
    }
}

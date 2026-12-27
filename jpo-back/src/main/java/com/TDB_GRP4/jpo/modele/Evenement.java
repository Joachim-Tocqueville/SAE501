package com.TDB_GRP4.jpo.modele;

import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Base64;
import java.util.ArrayList;
import java.util.List;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.OneToMany;
import jakarta.persistence.PrePersist;

@Entity
public class Evenement {
    @Id
    @GeneratedValue(strategy = GenerationType.AUTO)
    private Long id;
    private String titre;
    @Column(length = 2000)
    private String description;

    @Enumerated(EnumType.STRING)
    private TypeEvenement type;

    private LocalDateTime dateDebut;
    private LocalDateTime dateFin;
    private String lieu;
    private Integer capaciteMax;

    /** Code secret contenu dans le QR code de l'atelier : il permet de confirmer sa présence. Jamais renvoyé dans un DTO. */
    @Column(unique = true, length = 32)
    private String codePresence;

    @OneToMany(mappedBy = "evenement")
    private List<Inscription> inscriptions = new ArrayList<>();

    @OneToMany(mappedBy = "evenement", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<Ressource> ressources = new ArrayList<>();

    protected Evenement() {
    }

    public Evenement(Long id, String titre, String description, LocalDateTime dateDebut, LocalDateTime dateFin, String lieu, Integer capaciteMax) {
        this.id = id;
        this.titre = titre;
        this.description = description;
        this.dateDebut = dateDebut;
        this.dateFin = dateFin;
        this.lieu = lieu;
        this.capaciteMax = capaciteMax;
    }

    public Evenement(String titre, String description, TypeEvenement type, LocalDateTime dateDebut, LocalDateTime dateFin, String lieu, Integer capaciteMax) {
        this(null, titre, description, dateDebut, dateFin, lieu, capaciteMax);
        this.type = type;
    }

    public Integer nombreInscrits() {
        return inscriptions.size();
    }

    public Integer placesRestantes() {
        if (capaciteMax == null) {
            return Integer.MAX_VALUE;
        }
        return Math.max(0, capaciteMax - nombreInscrits());
    }

    public Boolean estComplet() {
        return placesRestantes() == 0;
    }

    private static final SecureRandom ALEATOIRE = new SecureRandom();

    /** Donne un code à un atelier qui n'en a pas encore (création). */
    @PrePersist
    void genererCodeSiAbsent() {
        if (codePresence == null) {
            regenererCodePresence();
        }
    }

    /** Nouveau code aléatoire (22 caractères, utilisable dans une URL) : l'ancien QR code ne marche plus. */
    public void regenererCodePresence() {
        byte[] octets = new byte[16];
        ALEATOIRE.nextBytes(octets);
        codePresence = Base64.getUrlEncoder().withoutPadding().encodeToString(octets);
    }

    public String getCodePresence() {
        return codePresence;
    }

    public void ajouterRessource(Ressource ressource) {
        ressource.setEvenement(this);
        ressources.add(ressource);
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

    public List<Inscription> getInscriptions() {
        return inscriptions;
    }

    public List<Ressource> getRessources() {
        return ressources;
    }
}

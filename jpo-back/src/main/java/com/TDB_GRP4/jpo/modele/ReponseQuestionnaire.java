package com.TDB_GRP4.jpo.modele;

import java.time.LocalDateTime;
import java.util.EnumSet;
import java.util.Set;

import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;

/**
 * Réponse au questionnaire de satisfaction sur la JPO. Anonyme : ni nom, ni email, ni lien avec un compte.
 * À ne pas confondre avec Retour, l'avis d'un participant sur un atelier précis.
 */
@Entity
public class ReponseQuestionnaire {
    @Id
    @GeneratedValue(strategy = GenerationType.AUTO)
    private Long id;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Decouverte decouverte;

    /** Peut être vide : la question est facultative. */
    @ElementCollection
    @Enumerated(EnumType.STRING)
    @Column(name = "espace", nullable = false)
    private Set<EspaceVisite> espaces = EnumSet.noneOf(EspaceVisite.class);

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private NoteAccueil accueil;

    @Column(length = 2000)
    private String commentaire;

    @Column(nullable = false)
    private LocalDateTime dateReponse;

    protected ReponseQuestionnaire() {
    }

    public ReponseQuestionnaire(Decouverte decouverte, Set<EspaceVisite> espaces, NoteAccueil accueil,
                                String commentaire, LocalDateTime dateReponse) {
        this.decouverte = decouverte;
        this.espaces.addAll(espaces);
        this.accueil = accueil;
        this.commentaire = commentaire;
        this.dateReponse = dateReponse;
    }

    public Long getId() {
        return id;
    }

    public Decouverte getDecouverte() {
        return decouverte;
    }

    public Set<EspaceVisite> getEspaces() {
        return espaces;
    }

    public NoteAccueil getAccueil() {
        return accueil;
    }

    public String getCommentaire() {
        return commentaire;
    }

    public LocalDateTime getDateReponse() {
        return dateReponse;
    }
}

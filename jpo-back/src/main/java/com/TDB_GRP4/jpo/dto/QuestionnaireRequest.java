package com.TDB_GRP4.jpo.dto;

import java.util.Set;

import com.TDB_GRP4.jpo.modele.Decouverte;
import com.TDB_GRP4.jpo.modele.EspaceVisite;
import com.TDB_GRP4.jpo.modele.NoteAccueil;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** Réponses envoyées par la page /questionnaire du front. */
public class QuestionnaireRequest {

    @NotNull(message = "Précisez comment vous avez connu la JPO")
    private Decouverte decouverte;

    /** Facultatif. */
    private Set<@NotNull(message = "Espace invalide") EspaceVisite> espaces = Set.of();

    @NotNull(message = "L'avis sur l'accueil est obligatoire")
    private NoteAccueil accueil;

    /** Facultatif. */
    @Size(max = 2000, message = "Le commentaire ne doit pas dépasser 2000 caractères")
    private String commentaire;

    public QuestionnaireRequest() {
    }

    public Decouverte getDecouverte() {
        return decouverte;
    }

    public void setDecouverte(Decouverte decouverte) {
        this.decouverte = decouverte;
    }

    public Set<EspaceVisite> getEspaces() {
        return espaces;
    }

    public void setEspaces(Set<EspaceVisite> espaces) {
        this.espaces = espaces == null ? Set.of() : espaces;
    }

    public NoteAccueil getAccueil() {
        return accueil;
    }

    public void setAccueil(NoteAccueil accueil) {
        this.accueil = accueil;
    }

    public String getCommentaire() {
        return commentaire;
    }

    /** Un commentaire vide est enregistré comme absent. */
    public void setCommentaire(String commentaire) {
        this.commentaire = commentaire == null || commentaire.isBlank() ? null : commentaire.trim();
    }
}

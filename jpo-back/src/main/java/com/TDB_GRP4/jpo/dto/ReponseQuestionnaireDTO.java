package com.TDB_GRP4.jpo.dto;

import java.time.LocalDateTime;
import java.util.List;

import com.TDB_GRP4.jpo.modele.Decouverte;
import com.TDB_GRP4.jpo.modele.EspaceVisite;
import com.TDB_GRP4.jpo.modele.NoteAccueil;
import com.TDB_GRP4.jpo.modele.ReponseQuestionnaire;

/** Une réponse au questionnaire, vue par l'admin. */
public class ReponseQuestionnaireDTO {

    private Long id;
    private Decouverte decouverte;
    private List<EspaceVisite> espaces;
    private NoteAccueil accueil;
    private String commentaire;
    private LocalDateTime date;

    public ReponseQuestionnaireDTO() {
    }

    public static ReponseQuestionnaireDTO depuis(ReponseQuestionnaire reponse) {
        ReponseQuestionnaireDTO dto = new ReponseQuestionnaireDTO();
        dto.id = reponse.getId();
        dto.decouverte = reponse.getDecouverte();
        dto.espaces = reponse.getEspaces().stream().sorted().toList();
        dto.accueil = reponse.getAccueil();
        dto.commentaire = reponse.getCommentaire();
        dto.date = reponse.getDateReponse();
        return dto;
    }

    public Long getId() {
        return id;
    }

    public Decouverte getDecouverte() {
        return decouverte;
    }

    public List<EspaceVisite> getEspaces() {
        return espaces;
    }

    public NoteAccueil getAccueil() {
        return accueil;
    }

    public String getCommentaire() {
        return commentaire;
    }

    public LocalDateTime getDate() {
        return date;
    }
}

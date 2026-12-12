package com.TDB_GRP4.jpo.dto;

import com.TDB_GRP4.jpo.modele.QuestionVraiFaux;

/** Une question du « Vrai ou faux » telle que renvoyée au front. */
public class QuestionVraiFauxDTO {

    private Long id;
    private String code;
    private String affirmation;
    private boolean reponse;
    private String explication;
    private boolean active;

    public QuestionVraiFauxDTO() {
    }

    public static QuestionVraiFauxDTO depuis(QuestionVraiFaux q) {
        QuestionVraiFauxDTO dto = new QuestionVraiFauxDTO();
        dto.id = q.getId();
        dto.code = q.getCode();
        dto.affirmation = q.getAffirmation();
        dto.reponse = Boolean.TRUE.equals(q.getReponse());
        dto.explication = q.getExplication();
        dto.active = Boolean.TRUE.equals(q.getActive());
        return dto;
    }

    public Long getId() {
        return id;
    }

    public String getCode() {
        return code;
    }

    public String getAffirmation() {
        return affirmation;
    }

    public boolean isReponse() {
        return reponse;
    }

    public String getExplication() {
        return explication;
    }

    public boolean isActive() {
        return active;
    }
}

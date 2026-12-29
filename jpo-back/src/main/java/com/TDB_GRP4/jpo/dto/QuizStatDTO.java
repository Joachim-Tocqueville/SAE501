package com.TDB_GRP4.jpo.dto;

/** Statistiques d'une question du « Vrai ou faux » pour le dashboard admin. */
public class QuizStatDTO {

    private String questionId;
    private String affirmation;
    private boolean reponse;
    private boolean active;
    private long total;
    private long correctes;

    public QuizStatDTO() {
    }

    public QuizStatDTO(String questionId, String affirmation, Boolean reponse, Boolean active, Long total, Long correctes) {
        this.questionId = questionId;
        this.affirmation = affirmation;
        this.reponse = Boolean.TRUE.equals(reponse);
        this.active = Boolean.TRUE.equals(active);
        this.total = total == null ? 0 : total;
        this.correctes = correctes == null ? 0 : correctes;
    }

    public String getQuestionId() {
        return questionId;
    }

    public String getAffirmation() {
        return affirmation;
    }

    public boolean isReponse() {
        return reponse;
    }

    public boolean isActive() {
        return active;
    }

    public long getTotal() {
        return total;
    }

    public long getCorrectes() {
        return correctes;
    }
}

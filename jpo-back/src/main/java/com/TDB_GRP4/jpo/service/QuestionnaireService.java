package com.TDB_GRP4.jpo.service;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.TDB_GRP4.jpo.dto.QuestionnaireRequest;
import com.TDB_GRP4.jpo.dto.ReponseQuestionnaireDTO;
import com.TDB_GRP4.jpo.modele.ReponseQuestionnaire;
import com.TDB_GRP4.jpo.repository.ReponseQuestionnaireRepository;

/** Questionnaire de satisfaction sur la JPO (anonyme). */
@Service
public class QuestionnaireService {

    private final ReponseQuestionnaireRepository reponseRepository;

    public QuestionnaireService(ReponseQuestionnaireRepository reponseRepository) {
        this.reponseRepository = reponseRepository;
    }

    @Transactional
    public void enregistrer(QuestionnaireRequest req) {
        reponseRepository.save(new ReponseQuestionnaire(req.getDecouverte(), req.getEspaces(), req.getAccueil(),
                req.getCommentaire(), LocalDateTime.now()));
    }

    /** Toutes les réponses, la plus récente en premier. */
    @Transactional(readOnly = true)
    public List<ReponseQuestionnaireDTO> reponses() {
        return reponseRepository.findAllByOrderByDateReponseDescIdDesc().stream()
                .map(ReponseQuestionnaireDTO::depuis)
                .toList();
    }
}

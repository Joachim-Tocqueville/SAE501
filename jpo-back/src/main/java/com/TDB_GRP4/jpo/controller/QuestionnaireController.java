package com.TDB_GRP4.jpo.controller;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import com.TDB_GRP4.jpo.dto.QuestionnaireRequest;
import com.TDB_GRP4.jpo.dto.ReponseQuestionnaireDTO;
import com.TDB_GRP4.jpo.service.QuestionnaireService;

import jakarta.validation.Valid;

/** Questionnaire de satisfaction : envoi public (sans compte), lecture réservée aux admins. */
@RestController
public class QuestionnaireController {

    private final QuestionnaireService questionnaireService;

    public QuestionnaireController(QuestionnaireService questionnaireService) {
        this.questionnaireService = questionnaireService;
    }

    /** POST /api/questionnaire : enregistre une réponse anonyme. */
    @PostMapping("/api/questionnaire")
    public ResponseEntity<Void> repondre(@Valid @RequestBody QuestionnaireRequest req) {
        questionnaireService.enregistrer(req);
        return ResponseEntity.noContent().build();
    }

    /** GET /api/admin/questionnaire : toutes les réponses (/api/admin/** est réservé au rôle ADMIN). */
    @GetMapping("/api/admin/questionnaire")
    public List<ReponseQuestionnaireDTO> reponses() {
        return questionnaireService.reponses();
    }
}

package com.TDB_GRP4.jpo.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.TDB_GRP4.jpo.dto.QuestionVraiFauxDTO;
import com.TDB_GRP4.jpo.dto.ReponseVraiFauxRequest;
import com.TDB_GRP4.jpo.dto.ScoreDTO;
import com.TDB_GRP4.jpo.dto.ScoreRequest;
import com.TDB_GRP4.jpo.modele.ScoreJeu;
import com.TDB_GRP4.jpo.service.MiniJeuxService;
import com.TDB_GRP4.jpo.service.QuizVraiFauxService;

import jakarta.validation.Valid;

/**
 * Routes publiques des mini-jeux (sans compte) :
 * - GET /api/quiz/questions : les questions actives du « Vrai ou faux » de la page d'accueil
 * - POST /api/quiz/reponses : une réponse anonyme à une question
 * - POST /api/jeu/scores et GET /api/jeu/scores?limite=5 : scores du jeu « Les couloirs de l'IUT »
 */
@RestController
public class MiniJeuxController {

    private final QuizVraiFauxService quizService;
    private final MiniJeuxService miniJeuxService;

    public MiniJeuxController(QuizVraiFauxService quizService, MiniJeuxService miniJeuxService) {
        this.quizService = quizService;
        this.miniJeuxService = miniJeuxService;
    }

    @GetMapping("/api/quiz/questions")
    public List<QuestionVraiFauxDTO> questions() {
        return quizService.questionsActives();
    }

    @PostMapping("/api/quiz/reponses")
    public ResponseEntity<Void> repondre(@Valid @RequestBody ReponseVraiFauxRequest requete) {
        quizService.enregistrerReponse(requete);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/api/jeu/scores")
    public ResponseEntity<ScoreDTO> enregistrerScore(@Valid @RequestBody ScoreRequest requete) {
        return ResponseEntity.status(HttpStatus.CREATED).body(miniJeuxService.enregistrerScore(requete));
    }

    @GetMapping("/api/jeu/scores")
    public List<ScoreDTO> classement(@RequestParam(defaultValue = ScoreJeu.COULOIRS) String jeu,
                                     @RequestParam(defaultValue = "10") int limite) {
        return miniJeuxService.classementDuJour(jeu, limite);
    }
}

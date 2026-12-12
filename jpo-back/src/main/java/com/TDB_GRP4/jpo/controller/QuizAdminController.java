package com.TDB_GRP4.jpo.controller;

import java.net.URI;
import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

import com.TDB_GRP4.jpo.dto.QuestionVraiFauxDTO;
import com.TDB_GRP4.jpo.dto.QuestionVraiFauxRequest;
import com.TDB_GRP4.jpo.dto.QuizStatDTO;
import com.TDB_GRP4.jpo.service.QuizVraiFauxService;

import jakarta.validation.Valid;

/** Gestion du « Vrai ou faux » depuis le dashboard (/api/admin/** est réservé au rôle ADMIN). */
@RestController
@RequestMapping("/api/admin/quiz")
public class QuizAdminController {

    private final QuizVraiFauxService quizService;

    public QuizAdminController(QuizVraiFauxService quizService) {
        this.quizService = quizService;
    }

    /** GET /api/admin/quiz/statistiques : par question, nombre de réponses et de bonnes réponses. */
    @GetMapping("/statistiques")
    public List<QuizStatDTO> statistiques() {
        return quizService.statistiques();
    }

    /** GET /api/admin/quiz/questions : toutes les questions, masquées comprises. */
    @GetMapping("/questions")
    public List<QuestionVraiFauxDTO> lister() {
        return quizService.toutesLesQuestions();
    }

    /** GET /api/admin/quiz/questions/{id} */
    @GetMapping("/questions/{id}")
    public QuestionVraiFauxDTO trouver(@PathVariable Long id) {
        return quizService.trouver(id);
    }

    /** POST /api/admin/quiz/questions : ajoute une question, renvoie 201 + son adresse. */
    @PostMapping("/questions")
    public ResponseEntity<QuestionVraiFauxDTO> creer(@Valid @RequestBody QuestionVraiFauxRequest req) {
        QuestionVraiFauxDTO cree = quizService.creer(req);
        URI adresse = ServletUriComponentsBuilder.fromCurrentRequest()
                .path("/{id}").buildAndExpand(cree.getId()).toUri();
        return ResponseEntity.created(adresse).body(cree);
    }

    /** PUT /api/admin/quiz/questions/{id} : modifie l'affirmation, la réponse, l'explication, la visibilité. */
    @PutMapping("/questions/{id}")
    public QuestionVraiFauxDTO modifier(@PathVariable Long id, @Valid @RequestBody QuestionVraiFauxRequest req) {
        return quizService.modifier(id, req);
    }

    /** DELETE /api/admin/quiz/questions/{id} : supprime la question et ses statistiques. */
    @DeleteMapping("/questions/{id}")
    public ResponseEntity<Void> supprimer(@PathVariable Long id) {
        quizService.supprimer(id);
        return ResponseEntity.noContent().build();
    }
}

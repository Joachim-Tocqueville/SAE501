package com.TDB_GRP4.jpo.service;

import java.text.Normalizer;
import java.time.LocalDateTime;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.TDB_GRP4.jpo.dto.QuestionVraiFauxDTO;
import com.TDB_GRP4.jpo.dto.QuestionVraiFauxRequest;
import com.TDB_GRP4.jpo.dto.QuizStatDTO;
import com.TDB_GRP4.jpo.dto.ReponseVraiFauxRequest;
import com.TDB_GRP4.jpo.exception.QuestionIntrouvableException;
import com.TDB_GRP4.jpo.modele.QuestionVraiFaux;
import com.TDB_GRP4.jpo.modele.ReponseVraiFaux;
import com.TDB_GRP4.jpo.repository.QuestionVraiFauxRepository;
import com.TDB_GRP4.jpo.repository.ReponseVraiFauxRepository;

/** Mini-jeu « Vrai ou faux » : questions (modifiables par l'admin), réponses des visiteurs, statistiques. */
@Service
public class QuizVraiFauxService {

    private final QuestionVraiFauxRepository questionRepository;
    private final ReponseVraiFauxRepository reponseRepository;

    public QuizVraiFauxService(QuestionVraiFauxRepository questionRepository, ReponseVraiFauxRepository reponseRepository) {
        this.questionRepository = questionRepository;
        this.reponseRepository = reponseRepository;
    }

    /* ----- Visiteurs ----- */

    /** Les questions proposées aux visiteurs (les questions masquées sont exclues). */
    @Transactional(readOnly = true)
    public List<QuestionVraiFauxDTO> questionsActives() {
        return questionRepository.findByActiveTrueOrderByIdAsc().stream().map(QuestionVraiFauxDTO::depuis).toList();
    }

    /** Enregistre une réponse anonyme ; refusée si la question n'existe pas. */
    @Transactional
    public void enregistrerReponse(ReponseVraiFauxRequest requete) {
        if (!questionRepository.existsByCode(requete.getQuestionId())) {
            throw new QuestionIntrouvableException();
        }
        reponseRepository.save(new ReponseVraiFaux(requete.getQuestionId(), requete.getCorrecte(), LocalDateTime.now()));
    }

    /* ----- Admin ----- */

    @Transactional(readOnly = true)
    public List<QuestionVraiFauxDTO> toutesLesQuestions() {
        return questionRepository.findAllByOrderByIdAsc().stream().map(QuestionVraiFauxDTO::depuis).toList();
    }

    @Transactional(readOnly = true)
    public QuestionVraiFauxDTO trouver(Long id) {
        return QuestionVraiFauxDTO.depuis(charger(id));
    }

    @Transactional
    public QuestionVraiFauxDTO creer(QuestionVraiFauxRequest req) {
        QuestionVraiFaux question = new QuestionVraiFaux(codeUnique(req.getAffirmation()), req.getAffirmation(),
                req.getReponse(), req.getExplication(), req.getActive() == null || req.getActive());
        return QuestionVraiFauxDTO.depuis(questionRepository.save(question));
    }

    /** Modifie l'affirmation, la réponse, l'explication et la visibilité ; le code ne change pas. */
    @Transactional
    public QuestionVraiFauxDTO modifier(Long id, QuestionVraiFauxRequest req) {
        QuestionVraiFaux question = charger(id);
        question.modifier(req.getAffirmation(), req.getReponse(), req.getExplication(),
                req.getActive() == null ? question.getActive() : req.getActive());
        return QuestionVraiFauxDTO.depuis(question);
    }

    /** Supprime la question et ses réponses. Pour la retirer en gardant ses statistiques, la masquer plutôt. */
    @Transactional
    public void supprimer(Long id) {
        QuestionVraiFaux question = charger(id);
        reponseRepository.supprimerPourQuestion(question.getCode());
        questionRepository.delete(question);
    }

    @Transactional(readOnly = true)
    public List<QuizStatDTO> statistiques() {
        return reponseRepository.statistiquesParQuestion();
    }

    private QuestionVraiFaux charger(Long id) {
        return questionRepository.findById(id).orElseThrow(QuestionIntrouvableException::new);
    }

    /**
     * Fabrique un code lisible à partir des premiers mots de l'affirmation
     * (« L'anglais ne sert à rien » → "l-anglais-ne-sert-a"), avec un suffixe s'il est déjà pris.
     */
    String codeUnique(String affirmation) {
        String sansAccents = Normalizer.normalize(affirmation, Normalizer.Form.NFD).replaceAll("\\p{M}", "");
        String[] mots = sansAccents.toLowerCase().replaceAll("[^a-z0-9]+", " ").trim().split(" ");
        StringBuilder base = new StringBuilder();
        for (int i = 0; i < mots.length && i < 5 && base.length() + mots[i].length() < 34; i++) {
            if (mots[i].isEmpty()) continue;
            if (!base.isEmpty()) base.append('-');
            base.append(mots[i]);
        }
        String racine = base.isEmpty() ? "question" : base.toString();
        String code = racine;
        for (int n = 2; questionRepository.existsByCode(code); n++) {
            code = racine + "-" + n;
        }
        return code;
    }
}

package com.TDB_GRP4.jpo.service;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.TDB_GRP4.jpo.dto.ScoreDTO;
import com.TDB_GRP4.jpo.dto.ScoreRequest;
import com.TDB_GRP4.jpo.modele.ScoreJeu;
import com.TDB_GRP4.jpo.repository.ScoreJeuRepository;

/** Scores du jeu de plateforme « Les couloirs de l'IUT ». */
@Service
public class MiniJeuxService {

    /** Taille maximale du classement renvoyé, quoi que demande le front. */
    static final int LIMITE_MAX = 20;

    private final ScoreJeuRepository scoreRepository;

    public MiniJeuxService(ScoreJeuRepository scoreRepository) {
        this.scoreRepository = scoreRepository;
    }

    @Transactional
    public ScoreDTO enregistrerScore(ScoreRequest requete) {
        ScoreJeu score = scoreRepository.save(new ScoreJeu(requete.getPseudo(), requete.getScore(), LocalDateTime.now()));
        return new ScoreDTO(score.getPseudo(), score.getScore());
    }

    /** Classement de la journée (depuis minuit). */
    @Transactional(readOnly = true)
    public List<ScoreDTO> classementDuJour(int limite) {
        int taille = Math.clamp(limite, 1, LIMITE_MAX);
        return scoreRepository
                .findByDateScoreGreaterThanEqualOrderByScoreDescDateScoreAsc(LocalDate.now().atStartOfDay(), PageRequest.of(0, taille))
                .stream()
                .map(s -> new ScoreDTO(s.getPseudo(), s.getScore()))
                .toList();
    }
}

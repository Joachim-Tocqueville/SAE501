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

/** Scores des mini-jeux : un classement par jeu. */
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
        ScoreJeu score = scoreRepository.save(new ScoreJeu(requete.getPseudo(), requete.getScore(),
                LocalDateTime.now(), requete.getJeu()));
        return new ScoreDTO(score.getPseudo(), score.getScore());
    }

    /** Classement de la journée (depuis minuit) pour un jeu. */
    @Transactional(readOnly = true)
    public List<ScoreDTO> classementDuJour(String jeu, int limite) {
        int taille = Math.clamp(limite, 1, LIMITE_MAX);
        return scoreRepository
                .findByJeuAndDateScoreGreaterThanEqualOrderByScoreDescDateScoreAsc(jeu, LocalDate.now().atStartOfDay(),
                        PageRequest.of(0, taille))
                .stream()
                .map(s -> new ScoreDTO(s.getPseudo(), s.getScore()))
                .toList();
    }
}

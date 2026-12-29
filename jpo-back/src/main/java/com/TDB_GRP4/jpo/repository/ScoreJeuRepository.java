package com.TDB_GRP4.jpo.repository;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import com.TDB_GRP4.jpo.modele.ScoreJeu;

public interface ScoreJeuRepository extends JpaRepository<ScoreJeu, Long> {

    /** Meilleurs scores d'un jeu depuis une date (le plus ancien gagne en cas d'égalité). */
    List<ScoreJeu> findByJeuAndDateScoreGreaterThanEqualOrderByScoreDescDateScoreAsc(String jeu, LocalDateTime depuis,
                                                                                      Pageable page);
}

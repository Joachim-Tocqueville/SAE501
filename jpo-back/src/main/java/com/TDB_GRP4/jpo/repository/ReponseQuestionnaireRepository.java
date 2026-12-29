package com.TDB_GRP4.jpo.repository;

import java.util.List;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import com.TDB_GRP4.jpo.modele.ReponseQuestionnaire;

public interface ReponseQuestionnaireRepository extends JpaRepository<ReponseQuestionnaire, Long> {

    /** Toutes les réponses, la plus récente en premier (espaces chargés dans la même requête). */
    @EntityGraph(attributePaths = "espaces")
    List<ReponseQuestionnaire> findAllByOrderByDateReponseDescIdDesc();
}

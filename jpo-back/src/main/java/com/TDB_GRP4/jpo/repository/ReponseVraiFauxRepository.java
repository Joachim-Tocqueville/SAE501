package com.TDB_GRP4.jpo.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.TDB_GRP4.jpo.dto.QuizStatDTO;
import com.TDB_GRP4.jpo.modele.ReponseVraiFaux;

public interface ReponseVraiFauxRepository extends JpaRepository<ReponseVraiFaux, Long> {

    /**
     * Pour chaque question (même sans réponse) : nombre total de réponses et nombre de bonnes réponses.
     * La jointure se fait sur le code de la question, gardé dans chaque réponse.
     */
    @Query("""
            select new com.TDB_GRP4.jpo.dto.QuizStatDTO(q.code, q.affirmation, q.reponse, q.active,
                   count(r), sum(case when r.correcte = true then 1L else 0L end))
            from QuestionVraiFaux q
            left join ReponseVraiFaux r on r.questionId = q.code
            group by q.id, q.code, q.affirmation, q.reponse, q.active
            order by q.id""")
    List<QuizStatDTO> statistiquesParQuestion();

    /** Supprime les réponses d'une question supprimée (sinon une future question au même code en hériterait). */
    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("delete from ReponseVraiFaux r where r.questionId = :code")
    int supprimerPourQuestion(@Param("code") String code);
}

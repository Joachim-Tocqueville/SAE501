package com.TDB_GRP4.jpo.repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.TDB_GRP4.jpo.modele.Inscription;

public interface InscriptionRepository extends JpaRepository<Inscription, Long> {

    /** Nombre d'inscrits à un événement (compté en base, fiable même si la liste inverse n'est pas à jour). */
    long countByEvenementId(Long evenementId);

    List<Inscription> findByEvenementId(Long evenementId);

    long countByParticipantId(Long participantId);

    boolean existsByParticipantIdAndEvenementId(Long participantId, Long evenementId);

    Optional<Inscription> findByParticipantIdAndEvenementId(Long participantId, Long evenementId);

    /** Supprime en une requête les inscriptions de ces participants (les places se libèrent). */
    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("delete from Inscription i where i.participant.id in :ids")
    int supprimerPourParticipants(@Param("ids") Collection<Long> ids);

    /** Les inscriptions d'un participant, de l'atelier le plus tôt au plus tard. */
    List<Inscription> findByParticipantIdOrderByEvenementDateDebutAsc(Long participantId);
}

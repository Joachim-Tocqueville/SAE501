package com.TDB_GRP4.jpo.repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.TDB_GRP4.jpo.modele.Retour;

public interface RetourRepository extends JpaRepository<Retour, Long> {

    /** Supprime en une requête tout ce qui appartient à ces participants (avant de supprimer les participants). */
    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("delete from Retour x where x.participant.id in :ids")
    int supprimerPourParticipants(@Param("ids") Collection<Long> ids);

    Optional<Retour> findByParticipantIdAndEvenementId(Long participantId, Long evenementId);

    /** Les avis d'un atelier, du plus ancien au plus récent. */
    List<Retour> findByEvenementIdOrderByDateAsc(Long evenementId);

    /** Supprime en une requête les avis d'un atelier (avant de supprimer l'atelier). */
    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("delete from Retour r where r.evenement.id = :id")
    int supprimerPourEvenement(@Param("id") Long id);
}

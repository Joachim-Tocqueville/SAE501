package com.TDB_GRP4.jpo.repository;

import java.util.Collection;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.TDB_GRP4.jpo.modele.ReponseParticipant;

public interface ReponseParticipantRepository extends JpaRepository<ReponseParticipant, Long> {

    /** Supprime en une requête tout ce qui appartient à ces participants (avant de supprimer les participants). */
    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("delete from ReponseParticipant x where x.participant.id in :ids")
    int supprimerPourParticipants(@Param("ids") Collection<Long> ids);
}

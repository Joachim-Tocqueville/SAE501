package com.TDB_GRP4.jpo.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.TDB_GRP4.jpo.modele.Participant;

import jakarta.persistence.LockModeType;

public interface ParticipantRepository extends JpaRepository<Participant, Long> {

    /** Retrouve le participant à qui appartient ce code de confirmation. */
    Optional<Participant> findByTokenConfirmation(String tokenConfirmation);

    Optional<Participant> findByEmailIgnoreCase(String email);

    /**
     * Charge le participant en le verrouillant jusqu'à la fin de la transaction :
     * ses inscriptions simultanées (double-clic, ateliers qui se chevauchent) passent l'une après l'autre.
     * L'email doit être déjà en minuscules (comme en base) : sans lower() sur la colonne, MariaDB
     * utilise l'index unique et ne verrouille qu'une ligne au lieu de toute la table.
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from Participant p where p.email = :email")
    Optional<Participant> verrouillerParEmail(@Param("email") String email);
}

package com.TDB_GRP4.jpo.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.TDB_GRP4.jpo.modele.Participant;

public interface ParticipantRepository extends JpaRepository<Participant, Long> {

    /** Retrouve le participant à qui appartient ce code de confirmation. */
    Optional<Participant> findByTokenConfirmation(String tokenConfirmation);

    Optional<Participant> findByEmailIgnoreCase(String email);
}

package com.TDB_GRP4.jpo.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.TDB_GRP4.jpo.modele.Inscription;

public interface InscriptionRepository extends JpaRepository<Inscription, Long> {

    /** Nombre d'inscrits à un événement (compté en base, fiable même si la liste inverse n'est pas à jour). */
    long countByEvenementId(Long evenementId);

    List<Inscription> findByEvenementId(Long evenementId);

    boolean existsByParticipantIdAndEvenementId(Long participantId, Long evenementId);

    Optional<Inscription> findByParticipantIdAndEvenementId(Long participantId, Long evenementId);

    /** Les inscriptions d'un participant, de l'atelier le plus tôt au plus tard. */
    List<Inscription> findByParticipantIdOrderByEvenementDateDebutAsc(Long participantId);
}

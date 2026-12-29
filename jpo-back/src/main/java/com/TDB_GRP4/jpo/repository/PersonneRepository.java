package com.TDB_GRP4.jpo.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.TDB_GRP4.jpo.modele.Personne;

public interface PersonneRepository extends JpaRepository<Personne, Long> {

    /** Recherche un compte (participant ou admin) par email, sans tenir compte de la casse. */
    Optional<Personne> findByEmailIgnoreCase(String email);

    boolean existsByEmailIgnoreCase(String email);

    /** Email déjà pris par une autre personne que celle-ci ? (modification d'un participant) */
    boolean existsByEmailIgnoreCaseAndIdNot(String email, Long id);
}

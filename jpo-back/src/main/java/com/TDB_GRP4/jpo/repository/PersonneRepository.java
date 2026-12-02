package com.TDB_GRP4.jpo.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.TDB_GRP4.jpo.modele.Personne;

public interface PersonneRepository extends JpaRepository<Personne, Long> {

    /** Recherche un compte (participant ou admin) par email, sans tenir compte de la casse. */
    Optional<Personne> findByEmailIgnoreCase(String email);

    boolean existsByEmailIgnoreCase(String email);
}

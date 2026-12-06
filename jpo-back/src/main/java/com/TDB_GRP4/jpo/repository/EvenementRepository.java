package com.TDB_GRP4.jpo.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.TDB_GRP4.jpo.modele.Evenement;

import jakarta.persistence.LockModeType;

public interface EvenementRepository extends JpaRepository<Evenement, Long> {

    List<Evenement> findAllByOrderByDateDebutAsc();

    /**
     * Charge l'événement en le verrouillant (SELECT ... FOR UPDATE) jusqu'à la fin de la transaction :
     * deux inscriptions au même atelier passent l'une après l'autre, la capacité est donc respectée.
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select e from Evenement e where e.id = :id")
    Optional<Evenement> verrouillerParId(@Param("id") Long id);
}

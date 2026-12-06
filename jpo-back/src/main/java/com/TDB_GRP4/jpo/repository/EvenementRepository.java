package com.TDB_GRP4.jpo.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.TDB_GRP4.jpo.modele.Evenement;

public interface EvenementRepository extends JpaRepository<Evenement, Long> {

    List<Evenement> findAllByOrderByDateDebutAsc();
}

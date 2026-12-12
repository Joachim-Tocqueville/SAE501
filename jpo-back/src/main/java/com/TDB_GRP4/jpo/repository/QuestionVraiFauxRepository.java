package com.TDB_GRP4.jpo.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.TDB_GRP4.jpo.modele.QuestionVraiFaux;

public interface QuestionVraiFauxRepository extends JpaRepository<QuestionVraiFaux, Long> {

    List<QuestionVraiFaux> findAllByOrderByIdAsc();

    List<QuestionVraiFaux> findByActiveTrueOrderByIdAsc();

    boolean existsByCode(String code);
}

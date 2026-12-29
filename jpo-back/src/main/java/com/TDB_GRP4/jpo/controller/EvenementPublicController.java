package com.TDB_GRP4.jpo.controller;

import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.TDB_GRP4.jpo.dto.EvenementDTO;
import com.TDB_GRP4.jpo.service.EvenementService;

/** Consultation publique du programme de la JPO. */
@RestController
@RequestMapping("/api/evenements")
public class EvenementPublicController {

    private final EvenementService evenementService;

    public EvenementPublicController(EvenementService evenementService) {
        this.evenementService = evenementService;
    }

    @GetMapping
    public List<EvenementDTO> lister() {
        return evenementService.lister();
    }
}

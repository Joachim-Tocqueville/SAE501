package com.TDB_GRP4.jpo.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.TDB_GRP4.jpo.dto.EvenementDTO;
import com.TDB_GRP4.jpo.service.ChoixAtelierService;

/**
 * Choix des ateliers par le participant connecté (/api/participant/** est réservé au rôle PARTICIPANT).
 * Le participant est identifié par l'email contenu dans son token (authentication.getName()).
 */
@RestController
@RequestMapping("/api/participant")
public class ParticipantAtelierController {

    private final ChoixAtelierService choixAtelierService;

    public ParticipantAtelierController(ChoixAtelierService choixAtelierService) {
        this.choixAtelierService = choixAtelierService;
    }

    /** GET /api/participant/evenements : tous les ateliers, avec "inscrit" pour le participant connecté. */
    @GetMapping("/evenements")
    public List<EvenementDTO> lister(Authentication authentication) {
        return choixAtelierService.lister(authentication.getName());
    }

    /** GET /api/participant/inscriptions : les ateliers auxquels le participant est inscrit. */
    @GetMapping("/inscriptions")
    public List<EvenementDTO> mesInscriptions(Authentication authentication) {
        return choixAtelierService.mesInscriptions(authentication.getName());
    }

    /** POST /api/participant/evenements/{id}/inscription : s'inscrire à un atelier. */
    @PostMapping("/evenements/{id}/inscription")
    public ResponseEntity<EvenementDTO> inscrire(@PathVariable Long id, Authentication authentication) {
        return ResponseEntity.status(HttpStatus.CREATED).body(choixAtelierService.inscrire(authentication.getName(), id));
    }

    /** DELETE /api/participant/evenements/{id}/inscription : se désinscrire (libère la place). */
    @DeleteMapping("/evenements/{id}/inscription")
    public ResponseEntity<Void> desinscrire(@PathVariable Long id, Authentication authentication) {
        choixAtelierService.desinscrire(authentication.getName(), id);
        return ResponseEntity.noContent().build();
    }
}

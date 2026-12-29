package com.TDB_GRP4.jpo.controller;

import java.net.URI;
import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

import com.TDB_GRP4.jpo.dto.EvenementDTO;
import com.TDB_GRP4.jpo.dto.EvenementRequest;
import com.TDB_GRP4.jpo.dto.SuppressionEvenementResponse;
import com.TDB_GRP4.jpo.service.EvenementService;

import jakarta.validation.Valid;

/** Gestion des ateliers par l'admin (/api/admin/** est réservé au rôle ADMIN). */
@RestController
@RequestMapping("/api/admin/evenements")
public class EvenementAdminController {

    private final EvenementService evenementService;

    public EvenementAdminController(EvenementService evenementService) {
        this.evenementService = evenementService;
    }

    /** GET /api/admin/evenements : tous les ateliers, triés par date de début. */
    @GetMapping
    public List<EvenementDTO> lister() {
        return evenementService.lister();
    }

    /** GET /api/admin/evenements/{id} */
    @GetMapping("/{id}")
    public EvenementDTO trouver(@PathVariable Long id) {
        return evenementService.trouver(id);
    }

    /** POST /api/admin/evenements : crée un atelier, renvoie 201 + son adresse. */
    @PostMapping
    public ResponseEntity<EvenementDTO> creer(@Valid @RequestBody EvenementRequest req) {
        EvenementDTO cree = evenementService.creer(req);
        URI adresse = ServletUriComponentsBuilder.fromCurrentRequest()
                .path("/{id}").buildAndExpand(cree.getId()).toUri();
        return ResponseEntity.created(adresse).body(cree);
    }

    /** PUT /api/admin/evenements/{id} : remplace tous les champs de l'atelier. */
    @PutMapping("/{id}")
    public EvenementDTO modifier(@PathVariable Long id, @Valid @RequestBody EvenementRequest req) {
        return evenementService.modifier(id, req);
    }

    /** DELETE /api/admin/evenements/{id} : supprime l'atelier et prévient ses inscrits par mail. */
    @DeleteMapping("/{id}")
    public SuppressionEvenementResponse supprimer(@PathVariable Long id) {
        return evenementService.supprimer(id);
    }
}

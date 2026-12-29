package com.TDB_GRP4.jpo.controller;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.TDB_GRP4.jpo.dto.ParticipantAdminDTO;
import com.TDB_GRP4.jpo.dto.ParticipantModificationRequest;
import com.TDB_GRP4.jpo.dto.SuppressionParticipantsRequest;
import com.TDB_GRP4.jpo.dto.SuppressionParticipantsResponse;
import com.TDB_GRP4.jpo.service.ParticipantAdminService;

import jakarta.validation.Valid;

/** Gestion des participants par l'admin (/api/admin/** est réservé au rôle ADMIN). */
@RestController
@RequestMapping("/api/admin/participants")
public class ParticipantAdminController {

    private final ParticipantAdminService participantAdminService;

    public ParticipantAdminController(ParticipantAdminService participantAdminService) {
        this.participantAdminService = participantAdminService;
    }

    /** GET /api/admin/participants?recherche=... : liste triée par nom, recherche facultative. */
    @GetMapping
    public List<ParticipantAdminDTO> lister(@RequestParam(required = false) String recherche) {
        return participantAdminService.lister(recherche);
    }

    /** GET /api/admin/participants/{id} : détail avec les ateliers où il est inscrit. */
    @GetMapping("/{id}")
    public ParticipantAdminDTO detail(@PathVariable Long id) {
        return participantAdminService.detail(id);
    }

    /** PUT /api/admin/participants/{id} : modifie nom, prénom, raison et email. */
    @PutMapping("/{id}")
    public ParticipantAdminDTO modifier(@PathVariable Long id, @Valid @RequestBody ParticipantModificationRequest req) {
        return participantAdminService.modifier(id, req);
    }

    /** DELETE /api/admin/participants/{id} : supprime un participant et tout ce qui lui appartient. */
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> supprimer(@PathVariable Long id) {
        participantAdminService.supprimerUn(id);
        return ResponseEntity.noContent().build();
    }

    /**
     * POST /api/admin/participants/suppression {"ids": [3, 7, 12]} : supprime plusieurs participants
     * (ou tous, avec « Tout sélectionner ») en une fois. Renvoie {"supprimes": N}.
     */
    @PostMapping("/suppression")
    public SuppressionParticipantsResponse supprimerPlusieurs(@Valid @RequestBody SuppressionParticipantsRequest req) {
        return new SuppressionParticipantsResponse(participantAdminService.supprimer(req.getIds()));
    }
}

package com.TDB_GRP4.jpo.controller;

import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.TDB_GRP4.jpo.dto.AvisRequest;
import com.TDB_GRP4.jpo.dto.PresenceDTO;
import com.TDB_GRP4.jpo.dto.PresenceRequest;
import com.TDB_GRP4.jpo.service.PresenceAvisService;

import jakarta.validation.Valid;

/**
 * Scan du QR code d'un atelier par le participant connecté (rôle PARTICIPANT) : présence puis avis.
 * Le participant est identifié par l'email contenu dans son token.
 */
@RestController
@RequestMapping("/api/participant/evenements/{id}")
public class PresenceAvisController {

    private final PresenceAvisService presenceAvisService;

    public PresenceAvisController(PresenceAvisService presenceAvisService) {
        this.presenceAvisService = presenceAvisService;
    }

    /** POST /api/participant/evenements/{id}/presence : confirme la présence avec le code du QR. */
    @PostMapping("/presence")
    public PresenceDTO confirmerPresence(@PathVariable Long id, @Valid @RequestBody PresenceRequest req,
                                         Authentication authentication) {
        return presenceAvisService.confirmerPresence(authentication.getName(), id, req.getCode());
    }

    /** PUT /api/participant/evenements/{id}/avis : laisse ou remplace son avis (présence confirmée exigée). */
    @PutMapping("/avis")
    public PresenceDTO enregistrerAvis(@PathVariable Long id, @Valid @RequestBody AvisRequest req,
                                       Authentication authentication) {
        return presenceAvisService.enregistrerAvis(authentication.getName(), id, req.getContenu());
    }
}

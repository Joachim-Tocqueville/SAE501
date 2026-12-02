package com.TDB_GRP4.jpo.controller;

import java.net.URI;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.TDB_GRP4.jpo.dto.EmailRequest;
import com.TDB_GRP4.jpo.dto.InscriptionRequest;
import com.TDB_GRP4.jpo.dto.MessageResponse;
import com.TDB_GRP4.jpo.dto.LoginRequest;
import com.TDB_GRP4.jpo.dto.LoginResponse;
import com.TDB_GRP4.jpo.dto.ParticipantDTO;
import com.TDB_GRP4.jpo.service.AuthService;
import com.TDB_GRP4.jpo.service.InscriptionService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;
    private final InscriptionService inscriptionService;

    public AuthController(AuthService authService, InscriptionService inscriptionService) {
        this.authService = authService;
        this.inscriptionService = inscriptionService;
    }

    /** POST /api/auth/login  {"email": "...", "password": "..."}  renvoie {"token": "...", "role": "..."} */
    @PostMapping("/login")
    public LoginResponse login(@Valid @RequestBody LoginRequest req) {
        return authService.connecter(req);
    }

    /** POST /api/auth/inscription : crée un compte participant et envoie le mail de confirmation. */
    @PostMapping("/inscription")
    public ResponseEntity<ParticipantDTO> inscription(@Valid @RequestBody InscriptionRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(inscriptionService.inscrire(req));
    }

    /** GET /api/auth/confirmer?token=... : lien cliqué dans le mail, redirige vers le front. */
    @GetMapping("/confirmer")
    public ResponseEntity<Void> confirmer(@RequestParam(required = false) String token) {
        String redirection = inscriptionService.confirmer(token);
        return ResponseEntity.status(HttpStatus.FOUND).location(URI.create(redirection)).build();
    }

    /** POST /api/auth/renvoyer-confirmation {"email": "..."} : renvoie un nouveau lien. */
    @PostMapping("/renvoyer-confirmation")
    public MessageResponse renvoyerConfirmation(@Valid @RequestBody EmailRequest req) {
        inscriptionService.renvoyerConfirmation(req.getEmail());
        return new MessageResponse("Si un compte non confirmé existe pour cet email, un nouveau lien a été envoyé.");
    }
}

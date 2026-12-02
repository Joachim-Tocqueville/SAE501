package com.TDB_GRP4.jpo.controller;

import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.TDB_GRP4.jpo.dto.LoginRequest;
import com.TDB_GRP4.jpo.dto.LoginResponse;
import com.TDB_GRP4.jpo.service.AuthService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    /** POST /api/auth/login  {"email": "...", "password": "..."}  renvoie {"token": "...", "role": "..."} */
    @PostMapping("/login")
    public LoginResponse login(@Valid @RequestBody LoginRequest req) {
        return authService.connecter(req);
    }
}

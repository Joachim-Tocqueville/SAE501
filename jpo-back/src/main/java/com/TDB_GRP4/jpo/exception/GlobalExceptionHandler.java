package com.TDB_GRP4.jpo.exception;

import java.util.LinkedHashMap;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import com.TDB_GRP4.jpo.dto.ErreurResponse;

/** Transforme les exceptions en réponses JSON lisibles par le front. */
@RestControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(IdentifiantsInvalidesException.class)
    public ResponseEntity<ErreurResponse> identifiantsInvalides(IdentifiantsInvalidesException e) {
        return erreur(HttpStatus.UNAUTHORIZED, e.getMessage(), null);
    }

    @ExceptionHandler(CompteNonConfirmeException.class)
    public ResponseEntity<ErreurResponse> compteNonConfirme(CompteNonConfirmeException e) {
        return erreur(HttpStatus.FORBIDDEN, e.getMessage(), null);
    }

    @ExceptionHandler(EmailDejaUtiliseException.class)
    public ResponseEntity<ErreurResponse> emailDejaUtilise(EmailDejaUtiliseException e) {
        return erreur(HttpStatus.CONFLICT, e.getMessage(), null);
    }

    @ExceptionHandler(EvenementIntrouvableException.class)
    public ResponseEntity<ErreurResponse> evenementIntrouvable(EvenementIntrouvableException e) {
        return erreur(HttpStatus.NOT_FOUND, e.getMessage(), null);
    }

    @ExceptionHandler(CapaciteInsuffisanteException.class)
    public ResponseEntity<ErreurResponse> capaciteInsuffisante(CapaciteInsuffisanteException e) {
        return erreur(HttpStatus.CONFLICT, e.getMessage(), null);
    }

    @ExceptionHandler(CompteIntrouvableException.class)
    public ResponseEntity<ErreurResponse> compteIntrouvable(CompteIntrouvableException e) {
        return erreur(HttpStatus.UNAUTHORIZED, e.getMessage(), null);
    }

    @ExceptionHandler(InscriptionRefuseeException.class)
    public ResponseEntity<ErreurResponse> inscriptionRefusee(InscriptionRefuseeException e) {
        return erreur(HttpStatus.CONFLICT, e.getMessage(), null);
    }

    @ExceptionHandler(InscriptionIntrouvableException.class)
    public ResponseEntity<ErreurResponse> inscriptionIntrouvable(InscriptionIntrouvableException e) {
        return erreur(HttpStatus.NOT_FOUND, e.getMessage(), null);
    }

    @ExceptionHandler(ParticipantIntrouvableException.class)
    public ResponseEntity<ErreurResponse> participantIntrouvable(ParticipantIntrouvableException e) {
        return erreur(HttpStatus.NOT_FOUND, e.getMessage(), null);
    }

    @ExceptionHandler(QuestionIntrouvableException.class)
    public ResponseEntity<ErreurResponse> questionIntrouvable(QuestionIntrouvableException e) {
        return erreur(HttpStatus.NOT_FOUND, e.getMessage(), null);
    }

    @ExceptionHandler(CodePresenceInvalideException.class)
    public ResponseEntity<ErreurResponse> codePresenceInvalide(CodePresenceInvalideException e) {
        return erreur(HttpStatus.FORBIDDEN, e.getMessage(), null);
    }

    @ExceptionHandler(PresenceRefuseeException.class)
    public ResponseEntity<ErreurResponse> presenceRefusee(PresenceRefuseeException e) {
        return erreur(HttpStatus.CONFLICT, e.getMessage(), null);
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ErreurResponse> validation(MethodArgumentNotValidException e) {
        Map<String, String> erreurs = new LinkedHashMap<>();
        for (FieldError fe : e.getBindingResult().getFieldErrors()) {
            erreurs.putIfAbsent(fe.getField(), fe.getDefaultMessage());
        }
        return erreur(HttpStatus.BAD_REQUEST, "Données invalides", erreurs);
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<ErreurResponse> corpsIllisible(HttpMessageNotReadableException e) {
        return erreur(HttpStatus.BAD_REQUEST, "Corps de requête invalide", null);
    }

    private ResponseEntity<ErreurResponse> erreur(HttpStatus status, String message, Map<String, String> erreurs) {
        return ResponseEntity.status(status).body(new ErreurResponse(status.value(), message, erreurs));
    }
}

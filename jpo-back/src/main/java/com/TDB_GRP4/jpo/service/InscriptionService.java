package com.TDB_GRP4.jpo.service;

import java.time.LocalDateTime;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.TDB_GRP4.jpo.dto.InscriptionRequest;
import com.TDB_GRP4.jpo.dto.ParticipantDTO;
import com.TDB_GRP4.jpo.exception.EmailDejaUtiliseException;
import com.TDB_GRP4.jpo.modele.Participant;
import com.TDB_GRP4.jpo.repository.ParticipantRepository;
import com.TDB_GRP4.jpo.repository.PersonneRepository;

/** Création des comptes participants et confirmation de leur adresse email. */
@Service
public class InscriptionService {

    private final ParticipantRepository participantRepository;
    private final PersonneRepository personneRepository;
    private final PasswordEncoder passwordEncoder;
    private final EmailService emailService;
    private final long expirationHeures;
    private final String urlFront;

    public InscriptionService(ParticipantRepository participantRepository,
                              PersonneRepository personneRepository,
                              PasswordEncoder passwordEncoder,
                              EmailService emailService,
                              @Value("${app.confirmation.expiration-heures}") long expirationHeures,
                              @Value("${app.url.front}") String urlFront) {
        this.participantRepository = participantRepository;
        this.personneRepository = personneRepository;
        this.passwordEncoder = passwordEncoder;
        this.emailService = emailService;
        this.expirationHeures = expirationHeures;
        this.urlFront = urlFront;
    }

    /** Crée un participant non confirmé et lui envoie le lien de confirmation. */
    /*
     * Pas de @Transactional ici volontairement : saveAndFlush enregistre le participant
     * en base tout de suite, et le mail n'est envoyé qu'ensuite. Ainsi on n'envoie jamais
     * un lien pour un compte qui n'a pas pu être enregistré.
     */
    public ParticipantDTO inscrire(InscriptionRequest req) {
        String email = req.getEmail().trim().toLowerCase();
        if (personneRepository.existsByEmailIgnoreCase(email)) {
            throw new EmailDejaUtiliseException();
        }

        Participant participant = new Participant(email, passwordEncoder.encode(req.getPassword()), email,
                req.getNom().trim(), req.getPrenom().trim(), req.getRaison(), false, false);
        nouveauCode(participant);
        try {
            participantRepository.saveAndFlush(participant);
        } catch (DataIntegrityViolationException e) {
            // Deux inscriptions simultanées avec le même email (double-clic) : la base refuse la seconde
            throw new EmailDejaUtiliseException();
        }

        emailService.envoyerConfirmation(participant, participant.getTokenConfirmation());
        return ParticipantDTO.depuis(participant);
    }

    /**
     * Confirme le compte correspondant au code reçu par mail.
     * @return l'adresse de la page du front vers laquelle rediriger le navigateur
     */
    @Transactional
    public String confirmer(String token) {
        if (token == null || token.isBlank()) {
            return urlFront + "/connexion?confirme=0&erreur=invalide";
        }
        Participant participant = participantRepository.findByTokenConfirmation(token).orElse(null);
        if (participant == null) {
            return urlFront + "/connexion?confirme=0&erreur=invalide";
        }
        if (participant.getTokenExpiration() == null || participant.getTokenExpiration().isBefore(LocalDateTime.now())) {
            return urlFront + "/connexion?confirme=0&erreur=expire";
        }
        participant.setVerifier(true);
        participant.setTokenConfirmation(null);
        participant.setTokenExpiration(null);
        participantRepository.save(participant);
        return urlFront + "/connexion?confirme=1";
    }

    /**
     * Renvoie un nouveau lien si un participant non confirmé existe pour cet email.
     * Ne fait rien sinon (le contrôleur répond toujours la même chose pour ne pas
     * révéler quels emails ont un compte).
     */
    public void renvoyerConfirmation(String email) {
        // Pas de @Transactional : le nouveau code est enregistré avant l'envoi du mail
        participantRepository.findByEmailIgnoreCase(email.trim())
                .filter(p -> !Boolean.TRUE.equals(p.getVerifier()))
                .ifPresent(p -> {
                    nouveauCode(p);
                    participantRepository.saveAndFlush(p);
                    emailService.envoyerConfirmation(p, p.getTokenConfirmation());
                });
    }

    /** Génère un nouveau code de confirmation (remplace l'ancien s'il existait). */
    private void nouveauCode(Participant participant) {
        participant.setTokenConfirmation(UUID.randomUUID().toString());
        participant.setTokenExpiration(LocalDateTime.now().plusHours(expirationHeures));
    }
}

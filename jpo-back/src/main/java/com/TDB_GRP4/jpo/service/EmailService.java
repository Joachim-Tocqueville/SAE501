package com.TDB_GRP4.jpo.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.MailException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

import com.TDB_GRP4.jpo.modele.Participant;

/** Envoi des mails de l'application. */
@Service
public class EmailService {

    private static final Logger log = LoggerFactory.getLogger(EmailService.class);

    private final JavaMailSender mailSender;
    private final String expediteur;
    private final String urlBack;
    private final long expirationHeures;

    public EmailService(JavaMailSender mailSender,
                        @Value("${app.mail.from}") String expediteur,
                        @Value("${app.url.back}") String urlBack,
                        @Value("${app.confirmation.expiration-heures}") long expirationHeures) {
        this.mailSender = mailSender;
        this.expediteur = expediteur;
        this.urlBack = urlBack;
        this.expirationHeures = expirationHeures;
    }

    /**
     * Envoie le lien de confirmation du compte.
     * Si l'envoi échoue (serveur mail éteint...), on l'écrit dans les logs sans bloquer
     * l'inscription : le participant pourra demander un nouveau lien.
     */
    public void envoyerConfirmation(Participant participant, String token) {
        String lien = urlBack + "/api/auth/confirmer?token=" + token;

        SimpleMailMessage message = new SimpleMailMessage();
        message.setFrom(expediteur);
        message.setTo(participant.getEmail());
        message.setSubject("Confirmez votre inscription à la JPO de l'IUT de Meaux");
        message.setText("Bonjour " + participant.getPrenom() + ",\n\n"
                + "Merci pour votre inscription à la journée portes ouvertes de l'IUT de Meaux,\n"
                + "le samedi 30 janvier 2027 de 9h30 à 17h (17 rue Jablinot, Meaux).\n\n"
                + "Pour confirmer votre compte, cliquez sur ce lien :\n"
                + lien + "\n\n"
                + "Ce lien est valable " + expirationHeures + " heures.\n\n"
                + "Si vous n'êtes pas à l'origine de cette inscription, ignorez ce message.\n");

        try {
            mailSender.send(message);
        } catch (MailException e) {
            log.error("Impossible d'envoyer le mail de confirmation à {}", participant.getEmail(), e);
        }
    }
}

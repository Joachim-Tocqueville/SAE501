package com.TDB_GRP4.jpo.service;

import java.time.LocalDateTime;
import java.util.Comparator;
import java.util.List;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.TDB_GRP4.jpo.dto.AvisAdminDTO;
import com.TDB_GRP4.jpo.dto.PresenceDTO;
import com.TDB_GRP4.jpo.dto.PresenceParticipantDTO;
import com.TDB_GRP4.jpo.dto.PresencesAtelierDTO;
import com.TDB_GRP4.jpo.exception.CodePresenceInvalideException;
import com.TDB_GRP4.jpo.exception.CompteIntrouvableException;
import com.TDB_GRP4.jpo.exception.EvenementIntrouvableException;
import com.TDB_GRP4.jpo.exception.PresenceRefuseeException;
import com.TDB_GRP4.jpo.modele.Evenement;
import com.TDB_GRP4.jpo.modele.Inscription;
import com.TDB_GRP4.jpo.modele.Participant;
import com.TDB_GRP4.jpo.modele.Retour;
import com.TDB_GRP4.jpo.repository.EvenementRepository;
import com.TDB_GRP4.jpo.repository.InscriptionRepository;
import com.TDB_GRP4.jpo.repository.ParticipantRepository;
import com.TDB_GRP4.jpo.repository.RetourRepository;

/** Présence aux ateliers (scan du QR code) et avis des participants. */
@Service
public class PresenceAvisService {

    private final EvenementRepository evenementRepository;
    private final InscriptionRepository inscriptionRepository;
    private final ParticipantRepository participantRepository;
    private final RetourRepository retourRepository;
    private final long margeMinutes;
    private final String urlFront;

    public PresenceAvisService(EvenementRepository evenementRepository, InscriptionRepository inscriptionRepository,
                               ParticipantRepository participantRepository, RetourRepository retourRepository,
                               @Value("${app.presence.marge-minutes}") long margeMinutes,
                               @Value("${app.url.front}") String urlFront) {
        this.evenementRepository = evenementRepository;
        this.inscriptionRepository = inscriptionRepository;
        this.participantRepository = participantRepository;
        this.retourRepository = retourRepository;
        this.margeMinutes = margeMinutes;
        this.urlFront = urlFront;
    }

    /**
     * Confirme la présence du participant à l'atelier dont il a scanné le QR code.
     * Le code est vérifié avant le créneau : sans le QR, on n'apprend rien sur l'atelier.
     * Rescanner ne fait pas d'erreur (la présence reste confirmée).
     */
    @Transactional
    public PresenceDTO confirmerPresence(String email, Long evenementId, String code) {
        Evenement atelier = atelier(evenementId);
        if (atelier.getCodePresence() == null || !atelier.getCodePresence().equals(code.trim())) {
            throw new CodePresenceInvalideException();
        }
        verifierCreneau(atelier);
        Participant participant = participant(email);
        Inscription inscription = inscriptionRepository.findByParticipantIdAndEvenementId(participant.getId(), evenementId)
                .orElseThrow(PresenceRefuseeException::nonInscrit);
        inscription.setPresent(true);
        return dto(atelier, participant);
    }

    /**
     * Crée l'avis du participant sur l'atelier, ou remplace celui qu'il avait déjà laissé.
     * Il faut avoir confirmé sa présence ; ensuite, pas de limite de temps.
     */
    @Transactional
    public PresenceDTO enregistrerAvis(String email, Long evenementId, String contenu) {
        Evenement atelier = atelier(evenementId);
        // Verrou sur le participant : deux envois simultanés (double appui) passent l'un après l'autre,
        // le second trouve l'avis du premier et le remplace au lieu d'en insérer un deuxième.
        Participant participant = participantRepository.verrouillerParEmail(email.trim().toLowerCase())
                .orElseThrow(CompteIntrouvableException::new);
        boolean present = inscriptionRepository.findByParticipantIdAndEvenementId(participant.getId(), evenementId)
                .map(i -> Boolean.TRUE.equals(i.getPresent())).orElse(false);
        if (!present) {
            throw PresenceRefuseeException.presenceNonConfirmee();
        }
        Retour avis = retourRepository.findByParticipantIdAndEvenementId(participant.getId(), evenementId)
                .orElseGet(() -> new Retour(participant, atelier, null, null));
        avis.setContenu(contenu.trim());
        avis.setDate(LocalDateTime.now());
        retourRepository.save(avis);
        return dto(atelier, participant);
    }

    /**
     * Lien encodé dans le QR code de l'atelier. Un atelier créé avant l'ajout des codes
     * (colonne vide en base) reçoit son code à ce moment-là.
     */
    @Transactional
    public String lienPresence(Long evenementId) {
        Evenement atelier = atelier(evenementId);
        if (atelier.getCodePresence() == null) {
            atelier.regenererCodePresence();
        }
        return lien(atelier);
    }

    /** Nouveau code : l'ancien QR code ne marche plus. Renvoie le nouveau lien. */
    @Transactional
    public String regenererCode(Long evenementId) {
        Evenement atelier = atelier(evenementId);
        atelier.regenererCodePresence();
        return lien(atelier);
    }

    /** Inscrits de l'atelier, triés par nom puis prénom, avec leur présence. */
    @Transactional(readOnly = true)
    public PresencesAtelierDTO presences(Long evenementId) {
        Evenement atelier = atelier(evenementId);
        List<PresenceParticipantDTO> participants = inscriptionRepository.findByEvenementId(evenementId).stream()
                .map(i -> new PresenceParticipantDTO(i.getParticipant().getId(), i.getParticipant().getNom(),
                        i.getParticipant().getPrenom(), i.getParticipant().getEmail(), Boolean.TRUE.equals(i.getPresent())))
                .sorted(Comparator.comparing((PresenceParticipantDTO p) -> p.getNom().toLowerCase())
                        .thenComparing(p -> p.getPrenom().toLowerCase()))
                .toList();
        long presents = participants.stream().filter(PresenceParticipantDTO::isPresent).count();
        return new PresencesAtelierDTO(atelier.getId(), atelier.getTitre(), participants.size(), presents, participants);
    }

    /** Avis laissés sur l'atelier, du plus ancien au plus récent. */
    @Transactional(readOnly = true)
    public List<AvisAdminDTO> avis(Long evenementId) {
        atelier(evenementId);
        return retourRepository.findByEvenementIdOrderByDateAsc(evenementId).stream()
                .map(r -> new AvisAdminDTO(r.getId(), r.getContenu(), r.getDate(),
                        r.getParticipant().getNom(), r.getParticipant().getPrenom()))
                .toList();
    }

    private Evenement atelier(Long evenementId) {
        return evenementRepository.findById(evenementId).orElseThrow(EvenementIntrouvableException::new);
    }

    private String lien(Evenement atelier) {
        return urlFront + "/presence/" + atelier.getId() + "?code=" + atelier.getCodePresence();
    }

    /** Accepté de dateDebut à dateFin + la marge (app.presence.marge-minutes). */
    private void verifierCreneau(Evenement atelier) {
        LocalDateTime maintenant = LocalDateTime.now();
        if (maintenant.isBefore(atelier.getDateDebut())) {
            throw PresenceRefuseeException.pasCommence();
        }
        if (maintenant.isAfter(atelier.getDateFin().plusMinutes(margeMinutes))) {
            throw PresenceRefuseeException.termine();
        }
    }

    private Participant participant(String email) {
        return participantRepository.findByEmailIgnoreCase(email).orElseThrow(CompteIntrouvableException::new);
    }

    private PresenceDTO dto(Evenement atelier, Participant participant) {
        String avis = retourRepository.findByParticipantIdAndEvenementId(participant.getId(), atelier.getId())
                .map(Retour::getContenu).orElse(null);
        return new PresenceDTO(atelier.getId(), atelier.getTitre(), true, avis);
    }
}

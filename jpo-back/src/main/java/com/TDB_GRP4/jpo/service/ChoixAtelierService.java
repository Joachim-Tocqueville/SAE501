package com.TDB_GRP4.jpo.service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.TDB_GRP4.jpo.dto.EvenementDTO;
import com.TDB_GRP4.jpo.exception.CompteIntrouvableException;
import com.TDB_GRP4.jpo.exception.EvenementIntrouvableException;
import com.TDB_GRP4.jpo.exception.InscriptionIntrouvableException;
import com.TDB_GRP4.jpo.exception.InscriptionRefuseeException;
import com.TDB_GRP4.jpo.modele.Evenement;
import com.TDB_GRP4.jpo.modele.Inscription;
import com.TDB_GRP4.jpo.modele.Participant;
import com.TDB_GRP4.jpo.repository.EvenementRepository;
import com.TDB_GRP4.jpo.repository.InscriptionRepository;
import com.TDB_GRP4.jpo.repository.ParticipantRepository;

/** Le participant connecté consulte les ateliers, s'y inscrit et s'en désinscrit. */
@Service
public class ChoixAtelierService {

    private final EvenementRepository evenementRepository;
    private final InscriptionRepository inscriptionRepository;
    private final ParticipantRepository participantRepository;

    public ChoixAtelierService(EvenementRepository evenementRepository, InscriptionRepository inscriptionRepository,
                               ParticipantRepository participantRepository) {
        this.evenementRepository = evenementRepository;
        this.inscriptionRepository = inscriptionRepository;
        this.participantRepository = participantRepository;
    }

    /** Tous les ateliers, du plus tôt au plus tard, en indiquant ceux où le participant est inscrit. */
    public List<EvenementDTO> lister(String email) {
        Participant participant = participant(email);
        Set<Long> mesAteliers = inscriptionRepository.findByParticipantIdOrderByEvenementDateDebutAsc(participant.getId())
                .stream()
                .map(i -> i.getEvenement().getId())
                .collect(Collectors.toSet());
        return evenementRepository.findAllByOrderByDateDebutAsc().stream()
                .map(e -> versDTO(e, mesAteliers.contains(e.getId())))
                .toList();
    }

    /** Les ateliers auxquels le participant est inscrit, du plus tôt au plus tard. */
    public List<EvenementDTO> mesInscriptions(String email) {
        Participant participant = participant(email);
        return inscriptionRepository.findByParticipantIdOrderByEvenementDateDebutAsc(participant.getId()).stream()
                .map(i -> versDTO(i.getEvenement(), true))
                .toList();
    }

    /**
     * Inscrit le participant à l'atelier.
     * Le participant puis l'atelier sont verrouillés jusqu'à la fin de la transaction : deux inscriptions
     * simultanées (dernière place, double-clic, ateliers qui se chevauchent) passent l'une après l'autre.
     */
    @Transactional
    public EvenementDTO inscrire(String email, Long evenementId) {
        Participant participant = verrouillerParticipant(email);
        Evenement atelier = evenementRepository.verrouillerParId(evenementId)
                .orElseThrow(EvenementIntrouvableException::new);

        if (aCommence(atelier)) {
            throw InscriptionRefuseeException.dejaCommence();
        }
        if (inscriptionRepository.existsByParticipantIdAndEvenementId(participant.getId(), evenementId)) {
            throw InscriptionRefuseeException.dejaInscrit();
        }
        long inscrits = inscriptionRepository.countByEvenementId(evenementId);
        if (atelier.getCapaciteMax() != null && inscrits >= atelier.getCapaciteMax()) {
            throw InscriptionRefuseeException.complet();
        }
        for (Inscription existante : inscriptionRepository.findByParticipantIdOrderByEvenementDateDebutAsc(participant.getId())) {
            if (seChevauchent(atelier, existante.getEvenement())) {
                throw InscriptionRefuseeException.chevauchement(existante.getEvenement().getTitre());
            }
        }

        try {
            inscriptionRepository.saveAndFlush(new Inscription(participant, atelier, LocalDateTime.now()));
        } catch (DataIntegrityViolationException e) {
            // Filet de sécurité : la contrainte d'unicité (participant, atelier) a refusé un doublon
            throw InscriptionRefuseeException.dejaInscrit();
        }
        return EvenementDTO.depuis(atelier, inscrits + 1, true);
    }

    /**
     * Désinscrit le participant : la place se libère. Impossible une fois l'atelier commencé.
     * Mêmes verrous que l'inscription, pris avant toute lecture : sur MariaDB, un double-clic
     * sur « Se désinscrire » donne 204 puis 404 (et pas une erreur 500).
     */
    @Transactional
    public void desinscrire(String email, Long evenementId) {
        Participant participant = verrouillerParticipant(email);
        Evenement atelier = evenementRepository.verrouillerParId(evenementId)
                .orElseThrow(EvenementIntrouvableException::new);
        Inscription inscription = inscriptionRepository.findByParticipantIdAndEvenementId(participant.getId(), evenementId)
                .orElseThrow(InscriptionIntrouvableException::new);
        if (aCommence(atelier)) {
            throw InscriptionRefuseeException.dejaCommence();
        }
        inscriptionRepository.delete(inscription);
    }

    private Participant verrouillerParticipant(String email) {
        return participantRepository.verrouillerParEmail(email.trim().toLowerCase())
                .orElseThrow(CompteIntrouvableException::new);
    }

    private Participant participant(String email) {
        return participantRepository.findByEmailIgnoreCase(email).orElseThrow(CompteIntrouvableException::new);
    }

    private static boolean aCommence(Evenement atelier) {
        return !atelier.getDateDebut().isAfter(LocalDateTime.now());
    }

    /** Chevauchement strict : un atelier qui finit à 11h et un autre qui commence à 11h ne se chevauchent pas. */
    private static boolean seChevauchent(Evenement a, Evenement b) {
        return a.getDateDebut().isBefore(b.getDateFin()) && a.getDateFin().isAfter(b.getDateDebut());
    }

    private EvenementDTO versDTO(Evenement e, boolean inscrit) {
        return EvenementDTO.depuis(e, inscriptionRepository.countByEvenementId(e.getId()), inscrit);
    }
}

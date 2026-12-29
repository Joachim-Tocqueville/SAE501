package com.TDB_GRP4.jpo.service;

import java.util.Collection;
import java.util.List;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.TDB_GRP4.jpo.dto.EvenementDTO;
import com.TDB_GRP4.jpo.dto.ParticipantAdminDTO;
import com.TDB_GRP4.jpo.dto.ParticipantModificationRequest;
import com.TDB_GRP4.jpo.exception.EmailDejaUtiliseException;
import com.TDB_GRP4.jpo.exception.ParticipantIntrouvableException;
import com.TDB_GRP4.jpo.modele.Participant;
import com.TDB_GRP4.jpo.repository.InscriptionRepository;
import com.TDB_GRP4.jpo.repository.ParticipantRepository;
import com.TDB_GRP4.jpo.repository.PersonneRepository;
import com.TDB_GRP4.jpo.repository.ReponseParticipantRepository;
import com.TDB_GRP4.jpo.repository.RetourRepository;

/** Gestion des participants par l'admin (surtout pour repartir de zéro à la JPO suivante). */
@Service
public class ParticipantAdminService {

    private final ParticipantRepository participantRepository;
    private final PersonneRepository personneRepository;
    private final InscriptionRepository inscriptionRepository;
    private final RetourRepository retourRepository;
    private final ReponseParticipantRepository reponseParticipantRepository;

    public ParticipantAdminService(ParticipantRepository participantRepository, PersonneRepository personneRepository,
                                   InscriptionRepository inscriptionRepository, RetourRepository retourRepository,
                                   ReponseParticipantRepository reponseParticipantRepository) {
        this.participantRepository = participantRepository;
        this.personneRepository = personneRepository;
        this.inscriptionRepository = inscriptionRepository;
        this.retourRepository = retourRepository;
        this.reponseParticipantRepository = reponseParticipantRepository;
    }

    /** Tous les participants (ou ceux qui correspondent à la recherche), triés par nom puis prénom. */
    public List<ParticipantAdminDTO> lister(String recherche) {
        String filtre = (recherche == null || recherche.isBlank()) ? null : recherche.trim();
        return participantRepository.rechercher(filtre).stream()
                .map(p -> ParticipantAdminDTO.depuis(p, inscriptionRepository.countByParticipantId(p.getId())))
                .toList();
    }

    /** Un participant avec les ateliers auxquels il est inscrit. */
    public ParticipantAdminDTO detail(Long id) {
        Participant p = charger(id);
        List<EvenementDTO> ateliers = inscriptionRepository.findByParticipantIdOrderByEvenementDateDebutAsc(id).stream()
                .map(i -> EvenementDTO.depuis(i.getEvenement(),
                        inscriptionRepository.countByEvenementId(i.getEvenement().getId())))
                .toList();
        return ParticipantAdminDTO.depuis(p, ateliers);
    }

    /**
     * Modifie nom, prénom, raison et email. Si l'email change, le participant devra se reconnecter
     * avec le nouveau (son token contient l'ancien email).
     */
    @Transactional
    public ParticipantAdminDTO modifier(Long id, ParticipantModificationRequest req) {
        Participant p = charger(id);
        String email = req.getEmail().trim().toLowerCase();
        if (personneRepository.existsByEmailIgnoreCaseAndIdNot(email, id)) {
            throw new EmailDejaUtiliseException();
        }
        p.setNom(req.getNom().trim());
        p.setPrenom(req.getPrenom().trim());
        p.setRaison(req.getRaison());
        p.setEmail(email);
        p.setUsername(email);
        try {
            participantRepository.saveAndFlush(p);
        } catch (DataIntegrityViolationException e) {
            // Email pris entre la vérification et l'enregistrement : la contrainte unique a refusé
            throw new EmailDejaUtiliseException();
        }
        return ParticipantAdminDTO.depuis(p, inscriptionRepository.countByParticipantId(id));
    }

    /**
     * Supprime ces participants avec leurs réponses au quiz, leurs avis et leurs inscriptions, en une
     * transaction (tout ou rien). Les identifiants inconnus ou d'admins sont ignorés.
     *
     * @return le nombre de participants réellement supprimés
     */
    @Transactional
    public int supprimer(Collection<Long> ids) {
        List<Participant> participants = participantRepository.verrouillerParIds(ids);
        if (participants.isEmpty()) {
            return 0;
        }
        List<Long> trouves = participants.stream().map(Participant::getId).toList();
        // Les enfants d'abord : sinon les clés étrangères bloquent la suppression des participants
        reponseParticipantRepository.supprimerPourParticipants(trouves);
        retourRepository.supprimerPourParticipants(trouves);
        inscriptionRepository.supprimerPourParticipants(trouves);
        // Par les entités (et non une requête) : Hibernate efface les deux tables participant et personne
        participantRepository.deleteAllById(trouves);
        return trouves.size();
    }

    /** Supprime un seul participant ; 404 s'il n'existe pas (ou si c'est un admin). */
    @Transactional
    public void supprimerUn(Long id) {
        if (supprimer(List.of(id)) == 0) {
            throw new ParticipantIntrouvableException();
        }
    }

    private Participant charger(Long id) {
        return participantRepository.findById(id).orElseThrow(ParticipantIntrouvableException::new);
    }
}

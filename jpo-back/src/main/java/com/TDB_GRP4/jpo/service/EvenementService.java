package com.TDB_GRP4.jpo.service;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

import com.TDB_GRP4.jpo.dto.EvenementDTO;
import com.TDB_GRP4.jpo.dto.EvenementRequest;
import com.TDB_GRP4.jpo.dto.SuppressionEvenementResponse;
import com.TDB_GRP4.jpo.exception.CapaciteInsuffisanteException;
import com.TDB_GRP4.jpo.exception.EvenementIntrouvableException;
import com.TDB_GRP4.jpo.modele.Evenement;
import com.TDB_GRP4.jpo.modele.Inscription;
import com.TDB_GRP4.jpo.repository.EvenementRepository;
import com.TDB_GRP4.jpo.repository.InscriptionRepository;
import com.TDB_GRP4.jpo.repository.RetourRepository;

/** Gestion des ateliers (événements) par l'admin. */
@Service
public class EvenementService {

    private final EvenementRepository evenementRepository;
    private final InscriptionRepository inscriptionRepository;
    private final RetourRepository retourRepository;
    private final EmailService emailService;
    private final TransactionTemplate transactionTemplate;

    public EvenementService(EvenementRepository evenementRepository, InscriptionRepository inscriptionRepository,
                            RetourRepository retourRepository, EmailService emailService, TransactionTemplate transactionTemplate) {
        this.evenementRepository = evenementRepository;
        this.inscriptionRepository = inscriptionRepository;
        this.retourRepository = retourRepository;
        this.emailService = emailService;
        this.transactionTemplate = transactionTemplate;
    }

    /** Ce qu'il faut garder d'un inscrit pour lui écrire une fois l'atelier supprimé. */
    private record InscritAPrevenir(String email, String prenom) {
    }

    private record AtelierSupprime(String titre, LocalDateTime dateDebut, List<InscritAPrevenir> inscrits) {
    }

    /** Tous les ateliers, du plus tôt au plus tard. */
    public List<EvenementDTO> lister() {
        return evenementRepository.findAllByOrderByDateDebutAsc().stream()
                .map(this::versDTO)
                .toList();
    }

    public EvenementDTO trouver(Long id) {
        return versDTO(charger(id));
    }

    @Transactional
    public EvenementDTO creer(EvenementRequest req) {
        Evenement e = new Evenement(req.getTitre().trim(), req.getDescription(), req.getType(),
                req.getDateDebut(), req.getDateFin(), nettoyer(req.getLieu()), req.getCapaciteMax());
        return EvenementDTO.depuis(evenementRepository.save(e), 0);
    }

    /** Remplace tous les champs. Refuse (409) une capacité inférieure au nombre d'inscrits. */
    @Transactional
    public EvenementDTO modifier(Long id, EvenementRequest req) {
        Evenement e = verrouiller(id);
        long inscrits = inscriptionRepository.countByEvenementId(id);
        if (req.getCapaciteMax() != null && req.getCapaciteMax() < inscrits) {
            throw new CapaciteInsuffisanteException(inscrits);
        }
        e.setTitre(req.getTitre().trim());
        e.setDescription(req.getDescription());
        e.setType(req.getType());
        e.setDateDebut(req.getDateDebut());
        e.setDateFin(req.getDateFin());
        e.setLieu(nettoyer(req.getLieu()));
        e.setCapaciteMax(req.getCapaciteMax());
        return EvenementDTO.depuis(e, inscrits);
    }

    /**
     * Supprime l'atelier, ses avis, ses inscriptions et ses ressources, puis prévient chaque inscrit par mail.
     * Pas de @Transactional sur la méthode : la suppression est enregistrée en base (transaction
     * ci-dessous) avant l'envoi des mails, pour ne jamais annoncer une annulation qui a échoué.
     */
    public SuppressionEvenementResponse supprimer(Long id) {
        AtelierSupprime supprime = transactionTemplate.execute(statut -> {
            Evenement e = verrouiller(id);
            List<Inscription> inscriptions = inscriptionRepository.findByEvenementId(id);
            List<InscritAPrevenir> inscrits = inscriptions.stream()
                    .map(i -> new InscritAPrevenir(i.getParticipant().getEmail(), i.getParticipant().getPrenom()))
                    .toList();
            retourRepository.supprimerPourEvenement(id);
            inscriptionRepository.deleteAll(inscriptions);
            evenementRepository.delete(e);
            return new AtelierSupprime(e.getTitre(), e.getDateDebut(), inscrits);
        });

        int prevenus = 0;
        for (InscritAPrevenir inscrit : supprime.inscrits()) {
            if (emailService.envoyerAnnulation(inscrit.email(), inscrit.prenom(), supprime.titre(), supprime.dateDebut())) {
                prevenus++;
            }
        }
        return new SuppressionEvenementResponse("Atelier supprimé", prevenus, supprime.inscrits().size() - prevenus);
    }

    private Evenement charger(Long id) {
        return evenementRepository.findById(id).orElseThrow(EvenementIntrouvableException::new);
    }

    /** Charge en verrouillant : aucune inscription ne peut passer pendant la modification ou la suppression. */
    private Evenement verrouiller(Long id) {
        return evenementRepository.verrouillerParId(id).orElseThrow(EvenementIntrouvableException::new);
    }

    private EvenementDTO versDTO(Evenement e) {
        return EvenementDTO.depuis(e, inscriptionRepository.countByEvenementId(e.getId()));
    }

    private static String nettoyer(String texte) {
        return texte == null ? null : texte.trim();
    }
}

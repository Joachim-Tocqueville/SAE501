package com.TDB_GRP4.jpo.controller;

import java.util.List;

import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.TDB_GRP4.jpo.dto.AvisAdminDTO;
import com.TDB_GRP4.jpo.dto.LienPresenceDTO;
import com.TDB_GRP4.jpo.dto.PresencesAtelierDTO;
import com.TDB_GRP4.jpo.service.PresenceAvisService;
import com.TDB_GRP4.jpo.service.QrCodeService;

/**
 * QR code de présence, présences et avis d'un atelier, pour les professeurs (rôle ADMIN).
 * Le PNG est protégé par le token : le front le récupère avec fetch + Authorization, puis URL.createObjectURL.
 */
@RestController
@RequestMapping("/api/admin/evenements/{id}")
public class PresenceAvisAdminController {

    private static final int TAILLE_QR = 400;

    private final PresenceAvisService presenceAvisService;
    private final QrCodeService qrCodeService;

    public PresenceAvisAdminController(PresenceAvisService presenceAvisService, QrCodeService qrCodeService) {
        this.presenceAvisService = presenceAvisService;
        this.qrCodeService = qrCodeService;
    }

    /** GET /api/admin/evenements/{id}/qrcode : image PNG du QR code, prête à imprimer. */
    @GetMapping("/qrcode")
    public ResponseEntity<byte[]> qrcode(@PathVariable Long id) {
        byte[] image = qrCodeService.png(presenceAvisService.lienPresence(id), TAILLE_QR);
        return ResponseEntity.ok().contentType(MediaType.IMAGE_PNG).body(image);
    }

    /** GET /api/admin/evenements/{id}/qrcode/lien : le lien contenu dans le QR code. */
    @GetMapping("/qrcode/lien")
    public LienPresenceDTO lien(@PathVariable Long id) {
        return new LienPresenceDTO(presenceAvisService.lienPresence(id));
    }

    /** POST /api/admin/evenements/{id}/qrcode/regenerer : nouveau code, l'ancien QR ne marche plus. */
    @PostMapping("/qrcode/regenerer")
    public LienPresenceDTO regenerer(@PathVariable Long id) {
        return new LienPresenceDTO(presenceAvisService.regenererCode(id));
    }

    /** GET /api/admin/evenements/{id}/presences : inscrits et présents. */
    @GetMapping("/presences")
    public PresencesAtelierDTO presences(@PathVariable Long id) {
        return presenceAvisService.presences(id);
    }

    /** GET /api/admin/evenements/{id}/avis : avis laissés sur l'atelier. */
    @GetMapping("/avis")
    public List<AvisAdminDTO> avis(@PathVariable Long id) {
        return presenceAvisService.avis(id);
    }
}

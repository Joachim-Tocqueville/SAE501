package com.TDB_GRP4.jpo.service;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import com.TDB_GRP4.jpo.dto.LoginRequest;
import com.TDB_GRP4.jpo.dto.LoginResponse;
import com.TDB_GRP4.jpo.exception.CompteNonConfirmeException;
import com.TDB_GRP4.jpo.exception.IdentifiantsInvalidesException;
import com.TDB_GRP4.jpo.modele.Admin;
import com.TDB_GRP4.jpo.modele.Participant;
import com.TDB_GRP4.jpo.modele.Personne;
import com.TDB_GRP4.jpo.repository.PersonneRepository;

@Service
public class AuthService {

    private final PersonneRepository personneRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    /**
     * Hash BCrypt d'un mot de passe bidon, comparé quand l'email est inconnu :
     * la réponse prend alors autant de temps que pour un vrai compte, sinon on pourrait
     * deviner quels emails sont inscrits en mesurant le temps de réponse.
     */
    private final String hashFactice;

    public AuthService(PersonneRepository personneRepository, PasswordEncoder passwordEncoder, JwtService jwtService) {
        this.personneRepository = personneRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.hashFactice = passwordEncoder.encode("mot-de-passe-factice-anti-timing");
    }

    /**
     * Vérifie l'email et le mot de passe puis renvoie un token.
     * Même message d'erreur si l'email est inconnu ou si le mot de passe est faux,
     * pour ne pas révéler quels emails ont un compte.
     */
    public LoginResponse connecter(LoginRequest req) {
        Personne personne = personneRepository.findByEmailIgnoreCase(req.getEmail().trim()).orElse(null);
        if (personne == null) {
            passwordEncoder.matches(req.getPassword(), hashFactice); // même durée qu'avec un vrai compte
            throw new IdentifiantsInvalidesException();
        }
        if (!passwordEncoder.matches(req.getPassword(), personne.getPassword())) {
            throw new IdentifiantsInvalidesException();
        }
        // Un participant doit avoir cliqué sur le lien reçu par mail avant de pouvoir se connecter
        if (personne instanceof Participant participant && !Boolean.TRUE.equals(participant.getVerifier())) {
            throw new CompteNonConfirmeException();
        }
        String role = roleDe(personne);
        return new LoginResponse(jwtService.genererToken(personne.getEmail(), role), role);
    }

    public static String roleDe(Personne personne) {
        return personne instanceof Admin ? "ADMIN" : "PARTICIPANT";
    }
}

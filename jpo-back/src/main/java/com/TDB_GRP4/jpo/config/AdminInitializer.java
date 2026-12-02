package com.TDB_GRP4.jpo.config;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import com.TDB_GRP4.jpo.modele.Admin;
import com.TDB_GRP4.jpo.repository.AdminRepository;
import com.TDB_GRP4.jpo.repository.PersonneRepository;

/**
 * Au démarrage de l'application, crée un compte admin s'il n'en existe aucun,
 * à partir de app.admin.email et app.admin.password (application.properties).
 */
@Component
public class AdminInitializer implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(AdminInitializer.class);

    private final AdminRepository adminRepository;
    private final PersonneRepository personneRepository;
    private final PasswordEncoder passwordEncoder;
    private final String email;
    private final String password;

    public AdminInitializer(AdminRepository adminRepository,
                            PersonneRepository personneRepository,
                            PasswordEncoder passwordEncoder,
                            @Value("${app.admin.email:}") String email,
                            @Value("${app.admin.password:}") String password) {
        this.adminRepository = adminRepository;
        this.personneRepository = personneRepository;
        this.passwordEncoder = passwordEncoder;
        this.email = email;
        this.password = password;
    }

    @Override
    public void run(ApplicationArguments args) {
        if (adminRepository.count() > 0) {
            return;
        }
        if (email == null || email.isBlank() || password == null || password.isBlank()) {
            log.warn("Aucun admin créé : app.admin.email / app.admin.password non renseignés");
            return;
        }
        if (personneRepository.existsByEmailIgnoreCase(email.trim())) {
            log.warn("Aucun admin créé : l'email {} est déjà utilisé par un autre compte", email);
            return;
        }
        adminRepository.save(new Admin("admin", passwordEncoder.encode(password), email));
        log.info("Admin initial créé : {}", email);
    }
}

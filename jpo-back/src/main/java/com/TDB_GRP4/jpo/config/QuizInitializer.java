package com.TDB_GRP4.jpo.config;

import java.util.List;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;

import com.TDB_GRP4.jpo.modele.QuestionVraiFaux;
import com.TDB_GRP4.jpo.repository.QuestionVraiFauxRepository;

/**
 * Au premier démarrage (table vide), ajoute les questions du « Vrai ou faux ».
 * Ensuite elles se modifient depuis le dashboard : ce fichier ne sert plus.
 * Les codes sont ceux utilisés par le front avant que les questions passent en base.
 */
@Component
public class QuizInitializer implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(QuizInitializer.class);

    private final QuestionVraiFauxRepository questionRepository;

    public QuizInitializer(QuestionVraiFauxRepository questionRepository) {
        this.questionRepository = questionRepository;
    }

    @Override
    public void run(ApplicationArguments args) {
        if (questionRepository.count() > 0) {
            return;
        }
        List<QuestionVraiFaux> questions = List.of(
            q("maths", "Il faut être fort en maths pour entrer en MMI.", false,
                "Ce qui compte surtout : de la curiosité pour le web, la vidéo ou le graphisme, le goût du travail en équipe, de la rigueur, et un bon niveau en français et en anglais."),
            q("bac-plus-3", "Le BUT MMI est un diplôme de niveau bac+3.", true,
                "C’est un diplôme de niveau 6 au RNCP, comme une licence : il se prépare en 3 ans et confère le grade de licence."),
            q("choix-parcours", "À Meaux, on choisit son parcours à la fin de la 1re année.", false,
                "À Meaux, on entre directement dans le parcours Développement web et dispositifs interactifs, dès la 1re année."),
            q("3d-vr", "En MMI à Meaux, on fait aussi de la 3D et de la réalité virtuelle.", true,
                "En 2e année, on découvre les dispositifs interactifs : 3D, réalité virtuelle et objets connectés. La maquette 3D de l’IUT de la visite virtuelle a été faite par des étudiants !"),
            q("alternance", "On peut être en alternance dès la 1re année.", false,
                "L’alternance se fait en 3e année : 1 semaine à l’IUT, 1 semaine en entreprise. Elle est même recommandée."),
            q("stages", "On fait au moins 22 semaines de stage en 3 ans.", true,
                "Entre 22 et 26 semaines au total : 4 semaines en 1re année, 8 à 12 en 2e année et 12 à 16 en 3e année (hors alternance)."),
            q("ects", "Les crédits ECTS, ce sont des notes sur 20.", false,
                "Ce sont des points obtenus en validant une partie de la formation : 30 par semestre, 180 pour le diplôme. Ils sont reconnus dans toute l’Europe."),
            q("quebec", "On peut partir étudier un semestre au Québec.", true,
                "Le semestre 4 peut se faire au Québec, sur dossier."),
            q("parcoursup", "On s’inscrit en BUT MMI directement auprès de l’IUT, sans passer par Parcoursup.", false,
                "Le BUT MMI se demande uniquement sur Parcoursup, pendant l’année de terminale : aucun dossier n’est à envoyer directement à l’IUT. L’admission se fait sur dossier."),
            q("bac-plus-5", "Après le BUT MMI, on peut continuer ses études jusqu’à bac+5.", true,
                "Le grade de licence ouvre l’accès aux masters à l’université et aux écoles d’ingénieurs en admission parallèle (ESIEE, IMAC…)."),
            q("site-etudiants", "Le site que vous êtes en train de visiter a été réalisé par des étudiants de MMI.", true,
                "Il a été conçu et développé par des étudiants de 3e année, dans le cadre d’un projet (SAÉ 501) : Next.js pour le site, Java Spring Boot pour le serveur."),
            q("projets-vs-cours", "En MMI, on passe plus de temps en projets d’équipe qu’en cours.", false,
                "Sur 2 600 h encadrées, environ 2 000 h sont des cours (CM, TD, TP) et 600 h des projets en équipe (SAÉ). Mais les cours sont très pratiques !"),
            q("anglais", "L’anglais ne sert à rien en MMI.", false,
                "L’anglais est au programme dès la 1re année : la documentation, les outils et beaucoup de métiers du web fonctionnent en anglais."));
        questionRepository.saveAll(questions);
        log.info("{} questions du « Vrai ou faux » ajoutées", questions.size());
    }

    private static QuestionVraiFaux q(String code, String affirmation, boolean reponse, String explication) {
        return new QuestionVraiFaux(code, affirmation, reponse, explication, true);
    }
}

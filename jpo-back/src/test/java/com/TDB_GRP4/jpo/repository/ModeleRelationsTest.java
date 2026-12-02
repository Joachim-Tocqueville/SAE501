package com.TDB_GRP4.jpo.repository;

import static org.junit.jupiter.api.Assertions.assertEquals;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.boot.jpa.test.autoconfigure.TestEntityManager;

import com.TDB_GRP4.jpo.modele.OptionReponse;
import com.TDB_GRP4.jpo.modele.Participant;
import com.TDB_GRP4.jpo.modele.Question;
import com.TDB_GRP4.jpo.modele.Quiz;
import com.TDB_GRP4.jpo.modele.Retour;

@DataJpaTest
class ModeleRelationsTest {

    @Autowired private TestEntityManager entityManager;

    @Test
    void quiz_persisteQuestionsEtOptionsEnCascade() {
        Quiz quiz = new Quiz(null, "Quiz JPO");
        Question q = new Question(null, "Combien de BUT ?", 1);
        q.ajouterOption(new OptionReponse(null, "6", true));
        q.ajouterOption(new OptionReponse(null, "2", false));
        quiz.ajouterQuestion(q);

        Long id = entityManager.persistFlushFind(quiz).getId();
        entityManager.clear();
        Quiz relu = entityManager.find(Quiz.class, id);

        assertEquals(1, relu.nombreQuestions());
        assertEquals(1, relu.getQuestions().get(0).getBonnesReponses().size());
    }

    @Test
    void retour_lieAuParticipant() {
        Participant p = entityManager.persist(new Participant("p", "h", "p@mail.fr", "P", "P", null, false, false));

        Retour r = entityManager.persistFlushFind(p.envoyerRetour("general", "Super JPO"));

        assertEquals(p.getId(), r.getParticipant().getId());
    }
}

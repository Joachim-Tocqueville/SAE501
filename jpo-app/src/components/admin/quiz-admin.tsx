"use client";

import { useState } from "react";
import { QuizQuestionManager } from "@/components/admin/quiz-question-manager";
import { QuizStats } from "@/components/admin/quiz-stats";

/** Onglet « Vrai ou faux » : statistiques des réponses, puis gestion des questions. */
export function QuizAdmin() {
  const [refreshKey, setRefreshKey] = useState(0);
  return (
    <div className="quiz-admin">
      <QuizStats refreshKey={refreshKey} />
      <QuizQuestionManager onChange={() => setRefreshKey((n) => n + 1)} />
    </div>
  );
}

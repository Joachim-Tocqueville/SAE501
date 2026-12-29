import { API_URL } from "@/lib/api";
import { clearAuthSession, readAuthSession } from "@/lib/auth-session";

/** Appel réservé à l'admin ; lève une erreur avec un message affichable si ça échoue */
export async function adminFetch(path: string, init?: { method?: string; signal?: AbortSignal }) {
  const session = readAuthSession();
  if (!session || session.role !== "ADMIN") {
    throw new Error("Votre session admin n’est plus disponible. Reconnectez-vous.");
  }

  let response: Response;
  try {
    response = await fetch(`${API_URL}/admin/${path}`, {
      ...init,
      headers: { Authorization: `Bearer ${session.token}` },
    });
  } catch {
    throw new Error("Impossible de joindre le serveur.");
  }
  if (response.status === 401 || response.status === 403) {
    clearAuthSession(session.token);
    throw new Error("Votre session admin a expiré. Reconnectez-vous.");
  }
  if (!response.ok) throw new Error(`Le serveur a répondu une erreur (${response.status}).`);
  return response;
}

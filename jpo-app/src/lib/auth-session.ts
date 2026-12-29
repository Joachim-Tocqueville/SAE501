export type AuthRole = "ADMIN" | "PARTICIPANT";

export type AuthSession = {
  token: string;
  role: AuthRole;
};

export const AUTH_SESSION_CHANGE_EVENT = "jpo-auth-change";

export function subscribeAuthSession(onChange: () => void) {
  window.addEventListener(AUTH_SESSION_CHANGE_EVENT, onChange);
  return () => window.removeEventListener(AUTH_SESSION_CHANGE_EVENT, onChange);
}

export function getAuthRoleSnapshot(): AuthRole | "anonymous" {
  return readAuthSession()?.role ?? "anonymous";
}

export function getAuthSessionExpiration(session: AuthSession): number | null {
  const encodedPayload = session.token.split(".")[1];
  if (!encodedPayload) return null;

  try {
    const base64 = encodedPayload.replace(/-/g, "+").replace(/_/g, "/");
    const payload: unknown = JSON.parse(atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, "=")));
    if (
      typeof payload !== "object" ||
      payload === null ||
      !("exp" in payload) ||
      typeof payload.exp !== "number" ||
      !Number.isFinite(payload.exp)
    ) {
      return null;
    }

    return payload.exp * 1000;
  } catch {
    return null;
  }
}

export function parseAuthSession(value: unknown): AuthSession | null {
  if (
    typeof value !== "object" ||
    value === null ||
    !("token" in value) ||
    !("role" in value) ||
    typeof value.token !== "string" ||
    (value.role !== "ADMIN" && value.role !== "PARTICIPANT")
  ) {
    return null;
  }

  return { token: value.token, role: value.role };
}

function readStoredAuthSession(): AuthSession | null {
  try {
    const storedSession = sessionStorage.getItem("jpo-auth");
    return storedSession ? parseAuthSession(JSON.parse(storedSession)) : null;
  } catch {
    return null;
  }
}

export function readAuthSession(): AuthSession | null {
  const session = readStoredAuthSession();
  const expiresAt = session ? getAuthSessionExpiration(session) : null;
  return expiresAt !== null && expiresAt <= Date.now() ? null : session;
}

export function saveAuthSession(session: AuthSession) {
  sessionStorage.setItem("jpo-auth", JSON.stringify(session));
  window.dispatchEvent(new Event(AUTH_SESSION_CHANGE_EVENT));
}

export function clearAuthSession(expectedToken?: string) {
  const session = readStoredAuthSession();
  if (!session || (expectedToken && session.token !== expectedToken)) return;

  sessionStorage.removeItem("jpo-auth");
  window.dispatchEvent(new Event(AUTH_SESSION_CHANGE_EVENT));
}

/**
 * Page où revenir après la connexion (paramètre ?retour=…). Seule la page de présence est acceptée :
 * sinon un lien piégé pourrait envoyer l'utilisateur vers un autre site juste après sa connexion.
 */
export function parseReturnPath(value: string | null): string | null {
  return value && /^\/presence\/\d+\?code=[\w-]+$/.test(value) ? value : null;
}

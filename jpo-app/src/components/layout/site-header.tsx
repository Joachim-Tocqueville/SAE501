"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Icon } from "@/components/ui/icon";
import {
  clearAuthSession,
  getAuthRoleSnapshot,
  getAuthSessionExpiration,
  readAuthSession,
  subscribeAuthSession,
} from "@/lib/auth-session";

const navigation = [
  { label: "Accueil", href: "/" },
  { label: "La formation", href: "/formation" },
  { label: "La JPO", href: "/programme" },
  { label: "Visite 360°", href: "/visite-360" },
  { label: "Le site de Meaux", href: "/campus" },
  { label: "Infos pratiques", href: "/itineraire" },
];

export function SiteHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const authRole = useSyncExternalStore(
    subscribeAuthSession,
    getAuthRoleSnapshot,
    () => "anonymous",
  );
  const isAdmin = authRole === "ADMIN";
  const isParticipant = authRole === "PARTICIPANT";
  const headerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const session = readAuthSession();
    if (!session) {
      clearAuthSession();
      return;
    }

    const expiresAt = getAuthSessionExpiration(session);
    if (expiresAt === null) return;

    let timeout: number;
    const checkExpiration = () => {
      const currentSession = readAuthSession();
      if (!currentSession || currentSession.token !== session.token) {
        clearAuthSession(session.token);
        return;
      }

      const remaining = getAuthSessionExpiration(currentSession);
      if (remaining === null) return;
      if (remaining <= Date.now()) {
        clearAuthSession(session.token);
        return;
      }

      timeout = window.setTimeout(checkExpiration, Math.min(remaining - Date.now(), 2_147_483_647));
    };
    const checkWhenVisible = () => {
      if (document.visibilityState === "visible") checkExpiration();
    };

    timeout = window.setTimeout(
      checkExpiration,
      Math.min(expiresAt - Date.now(), 2_147_483_647),
    );
    window.addEventListener("focus", checkExpiration);
    document.addEventListener("visibilitychange", checkWhenVisible);

    return () => {
      window.clearTimeout(timeout);
      window.removeEventListener("focus", checkExpiration);
      document.removeEventListener("visibilitychange", checkWhenVisible);
    };
  }, [authRole]);

  // Menu mobile : se ferme avec Échap ou un clic en dehors de l'en-tête
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && setMenuOpen(false);
    const onClick = (event: MouseEvent) => {
      if (!headerRef.current?.contains(event.target as Node)) setMenuOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("click", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("click", onClick);
    };
  }, [menuOpen]);

  const closeMenu = () => setMenuOpen(false);
  const logout = () => {
    clearAuthSession();
    closeMenu();
    router.replace("/");
  };

  return (
    <header className="site-header" ref={headerRef}>
      <Link className="brand" href="/" aria-label="MMI, Métiers du Multimédia et de l’Internet : accueil">
        {/* Logo exporté depuis Figma (charte graphique, proposition B) */}
        <img className="brand-logo" src="/logos/logo-mmi-icone.svg" alt="" />
        <span className="brand-name">
          Métiers du Multimédia
          <br />
          et de l’Internet
        </span>
      </Link>

      <nav className="main-nav" aria-label="Navigation principale">
        {navigation.map((item) => (
          <Link
            className={
              pathname === item.href ? "nav-link nav-link--active" : "nav-link"
            }
            aria-current={pathname === item.href ? "page" : undefined}
            href={item.href}
            key={item.label}
          >
            {item.label}
          </Link>
        ))}
      </nav>

      <div className="header-actions">
        {isAdmin ? (
          <>
            <button className="button button--logout button--small" type="button" onClick={logout}>
              Se déconnecter
            </button>
            <Link className="button button--primary button--small" href="/dashboard">
              Dashboard
            </Link>
          </>
        ) : isParticipant ? (
          <button className="button button--logout button--small" type="button" onClick={logout}>
            Se déconnecter
          </button>
        ) : (
          <>
            <Link className="button button--outline button--small" href="/inscription?mode=connexion#connexion">
              Se connecter
            </Link>
            <Link className="button button--primary button--small" href="/inscription">
              S’inscrire
            </Link>
          </>
        )}
      </div>

      {/* Bouton du menu mobile : ouvre / ferme le menu (croix quand il est ouvert) */}
      <button
        className={`mobile-menu${menuOpen ? " is-open" : ""}`}
        type="button"
        aria-expanded={menuOpen}
        aria-controls="navigation-mobile"
        aria-label={menuOpen ? "Fermer le menu" : "Ouvrir le menu"}
        onClick={() => setMenuOpen((open) => !open)}
      >
        <Icon name={menuOpen ? "plus" : "menu"} size={20} />
      </button>
      <nav
        className={`mobile-nav${menuOpen ? " is-open" : ""}`}
        id="navigation-mobile"
        aria-label="Navigation mobile"
      >
        {navigation.map((item) => (
          <Link
            href={item.href}
            key={item.label}
            aria-current={pathname === item.href ? "page" : undefined}
            onClick={closeMenu}
          >
            {item.label}
          </Link>
        ))}
        {/* Sur mobile et tablette, le bouton de l'en-tête passe dans le menu */}
        <span className="mobile-nav__actions">
          {isAdmin ? (
            <>
              <button className="button button--logout button--small" type="button" onClick={logout}>
                Se déconnecter
              </button>
              <Link className="button button--primary button--small" href="/dashboard" onClick={closeMenu}>
                Dashboard
              </Link>
            </>
          ) : isParticipant ? (
            <button className="button button--logout button--small" type="button" onClick={logout}>
              Se déconnecter
            </button>
          ) : (
            <>
              <Link
                className="button button--outline button--small"
                href="/inscription?mode=connexion#connexion"
                onClick={closeMenu}
              >
                Se connecter
              </Link>
              <Link className="button button--primary button--small" href="/inscription" onClick={closeMenu}>
                S’inscrire
              </Link>
            </>
          )}
        </span>
      </nav>
    </header>
  );
}

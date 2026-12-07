"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/ui/icon";

const navigation = [
  { label: "Accueil", href: "/" },
  { label: "La formation", href: "/formation" },
  { label: "Programme", href: "/programme" },
  { label: "Visite 360°", href: "/visite-360" },
  { label: "Le campus", href: "/campus" },
  { label: "Infos pratiques", href: "/itineraire" },
];

export function SiteHeader() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);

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
        <Link className="button button--outline button--small" href="/itineraire">
          <Icon name="map" size={13} />
          Mon itinéraire
        </Link>
        <Link className="button button--primary button--small" href="/inscription">
          S’inscrire
        </Link>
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
        {/* Sur mobile et tablette, les deux boutons de l'en-tête passent dans le menu */}
        <span className="mobile-nav__actions">
          <Link className="button button--outline button--small" href="/itineraire" onClick={closeMenu}>
            <Icon name="map" size={13} />
            Mon itinéraire
          </Link>
          <Link className="button button--primary button--small" href="/inscription" onClick={closeMenu}>
            S’inscrire
          </Link>
        </span>
      </nav>
    </header>
  );
}

import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { Icon } from "@/components/ui/icon";

/*
 * Briques communes des pages d'informations (mentions légales, RGPD, cookies, accessibilité).
 * But : des textes obligatoires mais lisibles, avec une « version courte » et des encadrés « En clair ».
 */

type IconName = ComponentProps<typeof Icon>["name"];

export const CONTACT_EMAIL = "mmi.meaux.iut@listes.univ-eiffel.fr";

export const infoNav = [
  { slug: "mentions-legales", label: "Mentions légales", icon: "info" },
  { slug: "confidentialite", label: "Vos données (RGPD)", icon: "lock" },
  { slug: "cookies", label: "Cookies", icon: "eye" },
  { slug: "accessibilite", label: "Accessibilité", icon: "users" },
] as const satisfies ReadonlyArray<{ slug: string; label: string; icon: IconName }>;

/** Onglets pour passer d'une page d'informations à l'autre */
export function InfoNav({ current }: { current: string }) {
  return (
    <nav className="info-nav" aria-label="Pages d’informations">
      {infoNav.map((item) => (
        <Link
          key={item.slug}
          href={`/informations/${item.slug}`}
          className={`info-nav__link${item.slug === current ? " is-active" : ""}`}
          aria-current={item.slug === current ? "page" : undefined}
        >
          <Icon name={item.icon} size={16} />
          {item.label}
        </Link>
      ))}
    </nav>
  );
}

/** « La version courte » : l'essentiel de la page en 3 points */
export function Tldr({ items }: { items: Array<{ icon: IconName; title: string; text: string }> }) {
  return (
    <section className="info-tldr" aria-labelledby="info-tldr-title">
      <header>
        <h2 id="info-tldr-title">La version courte</h2>
        <span className="info-tldr__badge">
          <Icon name="clock" size={13} />
          Lecture : 30 secondes
        </span>
      </header>
      <ul>
        {items.map((item) => (
          <li key={item.title}>
            <span className="info-tldr__icon">
              <Icon name={item.icon} size={20} />
            </span>
            <strong>{item.title}</strong>
            <span>{item.text}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Une partie numérotée, avec éventuellement un encadré « En clair » */
export function InfoSection({
  number,
  icon,
  title,
  plain,
  children,
}: {
  number: number;
  icon: IconName;
  title: string;
  plain?: ReactNode;
  children: ReactNode;
}) {
  const id = `partie-${number}`;
  return (
    <section className="card info-section" aria-labelledby={id}>
      <header className="info-section__header">
        <span className="info-section__number" aria-hidden="true">
          {String(number).padStart(2, "0")}
        </span>
        <span className="info-section__icon" aria-hidden="true">
          <Icon name={icon} size={18} />
        </span>
        <h2 id={id}>{title}</h2>
      </header>
      <div className="info-section__body">{children}</div>
      {plain && (
        <aside className="info-plain">
          <span className="info-plain__label">En clair</span>
          <p>{plain}</p>
        </aside>
      )}
    </section>
  );
}

/** Information encore manquante : bien visible pour que l'équipe pense à la compléter */
export function Todo({ children }: { children: ReactNode }) {
  return (
    <span className="info-todo">
      <Icon name="pen" size={12} />À compléter : {children}
    </span>
  );
}

/** Liste « libellé : valeur » (identité de l'éditeur, de l'hébergeur…) */
export function Facts({ items }: { items: Array<[string, ReactNode]> }) {
  return (
    <dl className="info-facts">
      {items.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Liste à cocher (ce qui est déjà fait) */
export function Checklist({ items }: { items: ReactNode[] }) {
  return (
    <ul className="info-checklist">
      {items.map((item, i) => (
        <li key={i}>
          <span aria-hidden="true">
            <Icon name="check" size={14} />
          </span>
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

/** Lien externe (nouvel onglet) */
export function External({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a className="info-link" href={href} target="_blank" rel="noopener noreferrer">
      {children}
      <span className="visually-hidden"> (nouvel onglet)</span>
    </a>
  );
}

/** Bas de page commun : date de mise à jour + contact */
export function InfoFooter() {
  return (
    <div className="info-footer">
      <div>
        <span className="eyebrow">Une question ?</span>
        <h2>On vous répond, promis.</h2>
        <p>Écrivez au département MMI de l’IUT de Meaux, on vous répond dès que possible.</p>
      </div>
      <a className="button button--mint" href={`mailto:${CONTACT_EMAIL}`}>
        <Icon name="mail" size={16} />
        Nous écrire
      </a>
      <small>Dernière mise à jour : décembre 2026</small>
    </div>
  );
}

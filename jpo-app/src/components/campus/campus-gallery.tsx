import Link from "next/link";
import { Icon } from "@/components/ui/icon";

/**
 * Vue 360° Google Maps intégrée (lecteur officiel : le crédit de l'auteur reste affiché).
 * photoId = valeur après « ik= » dans le lien Google Maps de la photo (commence par CAoS…).
 * heading = direction de départ en degrés (valeur « ya » du lien Google),
 * pitch = inclinaison (0 = horizon, négatif = vers le bas, positif = vers le haut).
 */
export const sphere = (photoId: string, heading: number, pitch = 0) =>
  `https://www.google.com/maps/embed?pb=!4v1764000000000!6m8!1m7!1s${photoId}!2m2!1d48.9546!2d2.8776!3f${heading}!4f${pitch}!5f0.78`;

export type GalleryItem =
  | {
      kind: "photo";
      src: string;
      caption: string;
      detail: string;
      credit?: string;
      wide?: boolean;
      /** Partie de la photo à garder dans la case, ex. "center 80%" (par défaut : le centre) */
      focus?: string;
    }
  | { kind: "sphere"; src: string; caption: string; wide?: boolean }
  | { kind: "info"; icon: "globe" | "cube"; title: string; text: string; tone: "mint" | "purple"; href?: string; cta?: string };

/** Mosaïque de vues 360°, photos et cases d'information */
export function CampusGallery({ items }: { items: GalleryItem[] }) {
  return (
    <div className="gallery">
      {items.map((item) =>
        item.kind === "sphere" ? (
          <figure className={`gallery-item gallery-item--sphere${item.wide ? " gallery-item--wide" : ""}`} key={item.src}>
            <iframe
              src={item.src}
              title={`Vue 360° : ${item.caption}`}
              loading="lazy"
              allowFullScreen
              referrerPolicy="no-referrer-when-downgrade"
            />
            <figcaption>
              <span className="gallery-sphere__badge">360°</span>
              <strong>{item.caption}</strong>
            </figcaption>
          </figure>
        ) : item.kind === "photo" ? (
          <figure className={`gallery-item${item.wide ? " gallery-item--wide" : ""}`} key={item.src}>
            <img src={item.src} alt={item.caption} loading="lazy" style={item.focus ? { objectPosition: item.focus } : undefined} />
            <figcaption>
              <strong>{item.caption}</strong>
              <span>{item.detail}</span>
              {item.credit && <small>{item.credit}</small>}
            </figcaption>
          </figure>
        ) : (
          <div className={`gallery-item gallery-tile gallery-tile--${item.tone}`} key={item.title}>
            <span className="gallery-tile__icon">
              <Icon name={item.icon} size={22} />
            </span>
            <strong>{item.title}</strong>
            <p>{item.text}</p>
            {item.href && (
              <Link className="gallery-tile__link" href={item.href}>
                {item.cta}
                <Icon name="arrow" size={14} />
              </Link>
            )}
          </div>
        ),
      )}
    </div>
  );
}

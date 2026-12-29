import { Icon } from "@/components/ui/icon";
import { EVENT_TYPE_LABELS, fillRate, type EventDTO, type ParticipantAdminDTO } from "@/lib/admin-types";

/*
 * Vue « Statistiques » du dashboard : chiffres clés, remplissage des ateliers,
 * prochains ateliers et état des comptes.
 */

type DashboardStatsProps = {
  participants: ParticipantAdminDTO[];
  ateliers: EventDTO[];
  loadedAt: number;
  onOpenSection: (section: "events" | "users") => void;
};

const plural = (n: number, word: string) => `${n} ${word}${n > 1 ? "s" : ""}`;

const formatTime = (value: string) =>
  new Date(value).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });

const formatDay = (value: string) =>
  new Date(value).toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "short" });

export function DashboardStats({ participants, ateliers, loadedAt, onOpenSection }: DashboardStatsProps) {
  const confirmed = participants.filter((participant) => participant.verifier === true).length;
  const pending = participants.length - confirmed;
  const registrations = ateliers.reduce((total, atelier) => total + atelier.nombreInscrits, 0);
  const limited = ateliers.filter((atelier) => atelier.capaciteMax !== null);
  const full = limited.filter((atelier) => atelier.placesRestantes === 0).length;
  const seatsLeft = limited.reduce((total, atelier) => total + (atelier.placesRestantes ?? 0), 0);
  const capacity = limited.reduce((total, atelier) => total + (atelier.capaciteMax ?? 0), 0);
  const globalRate = capacity > 0 ? Math.round(((capacity - seatsLeft) / capacity) * 100) : null;

  const upcoming = ateliers
    .filter((atelier) => new Date(atelier.dateDebut).getTime() >= loadedAt)
    .sort((a, b) => a.dateDebut.localeCompare(b.dateDebut))
    .slice(0, 4);

  // Les ateliers à capacité limitée, du plus rempli au moins rempli
  const byFill = [...limited].sort((a, b) => (fillRate(b) ?? 0) - (fillRate(a) ?? 0)).slice(0, 6);

  const kpis = [
    {
      icon: "users",
      tone: "purple",
      label: "Participants",
      value: participants.length,
      hint: `${plural(confirmed, "compte")} confirmé${confirmed > 1 ? "s" : ""}`,
    },
    {
      icon: "shield",
      tone: "yellow",
      label: "Comptes à confirmer",
      value: pending,
      hint: pending === 0 ? "Tout est à jour" : "E-mail de confirmation non validé",
    },
    {
      icon: "calendar",
      tone: "mint",
      label: "Ateliers",
      value: ateliers.length,
      hint: `${plural(upcoming.length, "atelier")} à venir`,
    },
    {
      icon: "check",
      tone: "purple",
      label: "Inscriptions aux ateliers",
      value: registrations,
      hint:
        participants.length > 0
          ? `${(registrations / participants.length).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} par participant`
          : "Aucun participant",
    },
    {
      icon: "lock",
      tone: "red",
      label: "Ateliers complets",
      value: full,
      hint: `sur ${plural(limited.length, "atelier")} à places limitées`,
    },
    {
      icon: "chart",
      tone: "mint",
      label: "Places restantes",
      value: seatsLeft,
      hint: globalRate === null ? "Aucune capacité définie" : `Remplissage global : ${globalRate} %`,
    },
  ] as const;

  return (
    <div className="dash-stats">
      <div className="dash-kpis">
        {kpis.map((kpi) => (
          <article className={`dash-kpi dash-kpi--${kpi.tone}`} key={kpi.label}>
            <span className="dash-kpi__icon">
              <Icon name={kpi.icon} size={19} />
            </span>
            <span className="dash-kpi__label">{kpi.label}</span>
            <strong className="dash-kpi__value">{kpi.value.toLocaleString("fr-FR")}</strong>
            <span className="dash-kpi__hint">{kpi.hint}</span>
          </article>
        ))}
      </div>

      <div className="dash-panels">
        {/* Remplissage */}
        <section className="dash-panel" aria-labelledby="dash-fill-heading">
          <header className="dash-panel__head">
            <div>
              <h3 id="dash-fill-heading">Remplissage des ateliers</h3>
              <p>Les ateliers à places limitées, du plus demandé au moins demandé.</p>
            </div>
            <button className="dash-link" type="button" onClick={() => onOpenSection("events")}>
              Tout voir
              <Icon name="arrow" size={14} />
            </button>
          </header>
          {byFill.length > 0 ? (
            <ul className="dash-fill">
              {byFill.map((atelier) => {
                const rate = fillRate(atelier) ?? 0;
                const level = rate >= 1 ? "full" : rate >= 0.75 ? "high" : "ok";
                return (
                  <li key={atelier.id}>
                    <div className="dash-fill__top">
                      <strong>{atelier.titre}</strong>
                      <span>
                        {atelier.nombreInscrits} / {atelier.capaciteMax}
                      </span>
                    </div>
                    <div
                      className={`dash-bar dash-bar--${level}`}
                      role="meter"
                      aria-valuemin={0}
                      aria-valuemax={atelier.capaciteMax ?? 0}
                      aria-valuenow={atelier.nombreInscrits}
                      aria-label={`Remplissage de ${atelier.titre}`}
                    >
                      <span style={{ width: `${Math.max(rate * 100, 2)}%` }} />
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="dash-empty">Aucun atelier n’a de capacité maximale.</p>
          )}
        </section>

        {/* Prochains ateliers */}
        <section className="dash-panel" aria-labelledby="dash-next-heading">
          <header className="dash-panel__head">
            <div>
              <h3 id="dash-next-heading">Prochains ateliers</h3>
              <p>Ce qui arrive dans la journée.</p>
            </div>
          </header>
          {upcoming.length > 0 ? (
            <ol className="dash-timeline">
              {upcoming.map((atelier) => (
                <li key={atelier.id}>
                  <time dateTime={atelier.dateDebut}>
                    <strong>{formatTime(atelier.dateDebut)}</strong>
                    <span>{formatDay(atelier.dateDebut)}</span>
                  </time>
                  <div>
                    <span className={`dash-type dash-type--${atelier.type.toLowerCase()}`}>
                      {EVENT_TYPE_LABELS[atelier.type]}
                    </span>
                    <strong>{atelier.titre}</strong>
                    <span className="dash-timeline__meta">
                      {atelier.lieu && (
                        <>
                          <Icon name="pin" size={13} />
                          {atelier.lieu} ·{" "}
                        </>
                      )}
                      {plural(atelier.nombreInscrits, "inscrit")}
                    </span>
                  </div>
                </li>
              ))}
            </ol>
          ) : (
            <p className="dash-empty">Aucun atelier à venir.</p>
          )}
        </section>

        {/* Comptes */}
        <section className="dash-panel dash-panel--wide" aria-labelledby="dash-accounts-heading">
          <header className="dash-panel__head">
            <div>
              <h3 id="dash-accounts-heading">Comptes participants</h3>
              <p>Un compte est confirmé quand le participant a validé son adresse e-mail.</p>
            </div>
            <button className="dash-link" type="button" onClick={() => onOpenSection("users")}>
              Gérer les comptes
              <Icon name="arrow" size={14} />
            </button>
          </header>
          <div className="dash-split" aria-hidden="true">
            <span className="dash-split__ok" style={{ flexGrow: confirmed || 0.0001 }} />
            <span className="dash-split__wait" style={{ flexGrow: pending || 0.0001 }} />
          </div>
          <div className="dash-legend">
            <span>
              <i className="dash-legend__ok" /> {plural(confirmed, "compte")} confirmé{confirmed > 1 ? "s" : ""}
            </span>
            <span>
              <i className="dash-legend__wait" /> {plural(pending, "compte")} en attente
            </span>
          </div>
        </section>
      </div>
    </div>
  );
}

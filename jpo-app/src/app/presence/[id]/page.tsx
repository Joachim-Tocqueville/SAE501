import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PresenceCheck } from "@/components/presence/presence-check";

/*
 * Page ouverte par le QR code d'un atelier : /presence/{id}?code=…
 * Elle confirme la présence du participant connecté, puis lui propose de laisser son avis.
 */

export const metadata: Metadata = {
  title: "Confirmer ma présence | JPO BUT MMI",
  robots: { index: false },
};

type PresencePageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ code?: string | string[] }>;
};

export default async function PresencePage({ params, searchParams }: PresencePageProps) {
  const { id } = await params;
  const { code } = await searchParams;
  if (!/^\d+$/.test(id)) notFound();

  return (
    <section className="container page-section presence-page">
      <PresenceCheck eventId={id} code={typeof code === "string" ? code : ""} />
    </section>
  );
}

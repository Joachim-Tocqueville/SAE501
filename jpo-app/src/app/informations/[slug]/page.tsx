import { notFound } from "next/navigation";
import { InfoFooter, InfoNav } from "@/components/info/info-blocks";
import { infoPages } from "@/components/info/info-pages";
import { PageIntro } from "@/components/ui/page-intro";

/*
 * Pages d'informations liées depuis le footer : mentions légales, RGPD, cookies, accessibilité.
 * Le contenu est dans components/info/info-pages.tsx.
 */

export function generateStaticParams() {
  return Object.keys(infoPages).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const page = infoPages[slug];
  return {
    title: page ? `${page.title} | JPO BUT MMI` : "JPO BUT MMI",
    description: page?.intro,
  };
}

export default async function InformationPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const page = infoPages[slug];
  if (!page) notFound();
  const { Content } = page;

  return (
    <>
      <PageIntro eyebrow="Informations" title={page.title} description={page.intro} />
      <section className="container page-section page-section--last info-page">
        <InfoNav current={slug} />
        <div className="info-page__content">
          <Content />
          <InfoFooter />
        </div>
      </section>
    </>
  );
}

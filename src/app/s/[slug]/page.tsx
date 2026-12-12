import { notFound } from "next/navigation";
import { getPublishedSite } from "@/lib/sites";
import type { LandingPage } from "@/lib/ai-prompts";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const site = await getPublishedSite(slug);
  if (!site) return { title: "Not found — WEALTHOS" };
  const page = (site.content as { page?: LandingPage }).page;
  return {
    title: page?.pageTitle ?? site.title,
    description: page?.metaDescription ?? site.title,
  };
}

export default async function PublishedSitePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const site = await getPublishedSite(slug);
  if (!site) notFound();
  const page = (site.content as { page?: LandingPage }).page;
  if (!page) notFound();

  return (
    <div className="min-h-screen">
      <section className="border-b border-border/60 bg-card/30">
        <div className="mx-auto max-w-3xl px-4 py-20 text-center sm:px-6 sm:py-28">
          <h1 className="text-balance text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">
            {page.hero.headline}
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-pretty text-base text-muted-foreground sm:text-lg">
            {page.hero.subheadline}
          </p>
          <div className="mt-8 flex flex-col items-center gap-4">
            <span className="rounded-xl bg-emerald px-6 py-3 text-sm font-medium text-emerald-950">
              {page.hero.cta}
            </span>
            <p className="text-xs text-muted-foreground">{page.hero.socialProofNote}</p>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <div className="space-y-10">
          {page.sections.map((section) => (
            <div key={section.heading}>
              <h2 className="text-2xl font-semibold tracking-tight">{section.heading}</h2>
              <p className="mt-3 leading-relaxed text-muted-foreground">{section.body}</p>
              {section.bullets?.length ? (
                <ul className="mt-4 space-y-2 text-muted-foreground">
                  {section.bullets.map((b) => (
                    <li key={b} className="flex gap-2">
                      <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald" />
                      {b}
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          ))}
        </div>

        {page.faq.length ? (
          <div className="mt-16">
            <h2 className="text-2xl font-semibold tracking-tight">Questions</h2>
            <dl className="mt-4 space-y-3">
              {page.faq.map((item) => (
                <div key={item.question} className="surface p-4">
                  <dt className="font-medium">{item.question}</dt>
                  <dd className="mt-1.5 text-sm text-muted-foreground">{item.answer}</dd>
                </div>
              ))}
            </dl>
          </div>
        ) : null}
      </section>

      <footer className="border-t border-border/60">
        <div className="mx-auto max-w-3xl px-4 py-10 text-center text-xs text-muted-foreground sm:px-6">
          {page.footer}
        </div>
      </footer>
    </div>
  );
}

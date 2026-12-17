import "server-only";
import type { LandingPage } from "./ai-prompts";

const emptyLandingPage: LandingPage = {
  pageTitle: "Untitled page",
  metaDescription: "",
  hero: { headline: "Untitled page", subheadline: "", cta: "", socialProofNote: "" },
  sections: [],
  faq: [],
  footer: "",
  colorMood: "",
};

function asString(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

/**
 * Turns whatever was stored into a shape the public page can always render.
 *
 * Published rows can predate the current schema, or be written by hand, so
 * every field is read defensively. A missing page still gets the headings
 * the template needs rather than a blank screen.
 */
export function normalizeLandingPage(content: unknown): LandingPage {
  const page = asRecord(asRecord(content).page);
  const hero = asRecord(page.hero);
  const sections = Array.isArray(page.sections)
    ? page.sections.map((section) => {
        const entry = asRecord(section);
        return {
          heading: asString(entry.heading),
          body: asString(entry.body),
          bullets: Array.isArray(entry.bullets) ? entry.bullets.filter((b) => typeof b === "string") : [],
        };
      })
    : [];
  const faq = Array.isArray(page.faq)
    ? page.faq.map((item) => {
        const entry = asRecord(item);
        return { question: asString(entry.question), answer: asString(entry.answer) };
      })
    : [];

  return {
    pageTitle: asString(page.pageTitle, emptyLandingPage.pageTitle),
    metaDescription: asString(page.metaDescription),
    hero: {
      headline: asString(hero.headline, emptyLandingPage.hero.headline),
      subheadline: asString(hero.subheadline),
      cta: asString(hero.cta),
      socialProofNote: asString(hero.socialProofNote),
    },
    sections,
    faq,
    footer: asString(page.footer),
    colorMood: asString(page.colorMood),
  };
}

/** True when the stored content carries a landing page worth showing. */
export function hasLandingPage(content: unknown): boolean {
  const page = asRecord(asRecord(content).page);
  const hero = asRecord(page.hero);
  return Boolean(asString(hero.headline).trim());
}

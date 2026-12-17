import type {
  BusinessPlan,
  DigitalProduct,
  Idea,
  LandingPage,
  MarketingKit,
} from "./ai-prompts";

/**
 * Plain-text versions of every generated artefact.
 *
 * They power the copy buttons, so what a user pastes elsewhere is exactly
 * what the tool produced — no extra commentary, no invented numbers.
 */

const line = (label: string, value: string) => `${label}: ${value}`;
const bullet = (value: string) => `- ${value}`;

export function ideaToText(idea: Idea): string {
  return [
    idea.name,
    idea.tagline,
    "",
    line("What it is", idea.description),
    line("Target customers", idea.targetCustomers),
    line("Competition", idea.competition),
    line("Estimated monthly revenue", `${idea.estimatedMonthlyRevenue} (estimate)`),
    line("Time to first sale", idea.timeToFirstSale),
    line("Difficulty", idea.difficulty),
    "",
    "Monetization",
    ...idea.monetization.map(bullet),
    "",
    `Startup cost: ${idea.startupCost.total}`,
    ...idea.startupCost.items.map(bullet),
    "",
    "First 7 days",
    ...idea.sevenDayPlan.map((day, index) => `${index + 1}. ${day}`),
    "",
    "First 10 customers",
    ...idea.firstTenCustomers.map((step, index) => `${index + 1}. ${step}`),
    "",
    "Free tools to launch",
    ...idea.freeTools.map(bullet),
    "",
    "Margins",
    line("Gross margin", idea.profitMargins.grossMargin),
    line("Net margin", idea.profitMargins.netMargin),
    ...idea.profitMargins.monthlyExpenses.map(bullet),
    line("Note", idea.profitMargins.note),
    "",
    "Risks",
    ...idea.risks.map(bullet),
    "",
    "Competitors",
    ...idea.competitorAnalysis.competitors.map(bullet),
    line("Your edge", idea.competitorAnalysis.yourEdge),
    "",
    "Validate before you spend",
    ...idea.validationStrategy.steps.map((step, index) => `${index + 1}. ${step}`),
    line("Go / no-go criteria", idea.validationStrategy.successCriteria),
    line("Spend limit", idea.validationStrategy.spendLimit),
    "",
    "How to stand out",
    ...idea.differentiation.map(bullet),
    "",
    line("Reality check", idea.revenueRealityCheck),
  ].join("\n");
}

export function planToText(plan: BusinessPlan): string {
  return [
    `${plan.brandName} — ${plan.brandTagline}`,
    "",
    "Executive summary",
    plan.executiveSummary,
    "",
    line("Business model", plan.businessModel),
    line("Logo concept", plan.logoConcept),
    line("Target market", plan.targetMarket),
    "",
    "Pricing",
    ...plan.pricingStrategy.map((tier) =>
      [`${tier.tier} — ${tier.price}`, ...tier.includes.map(bullet)].join("\n"),
    ),
    "",
    "Launch roadmap",
    ...plan.launchRoadmap.map((phase) =>
      [`${phase.phase} (${phase.weeks})`, ...phase.tasks.map(bullet)].join("\n"),
    ),
    "",
    ...(plan.dayByDayLaunchPlan?.length
      ? [
          "Day-by-day launch plan",
          ...plan.dayByDayLaunchPlan.map(
            (step) => `${step.day} — ${step.action} (done when: ${step.doneWhen})`,
          ),
        ]
      : []),
    "",
    "Key metrics",
    ...plan.keyMetrics.map((metric) => `${metric.metric}: ${metric.target}`),
    "",
    "Risks",
    ...plan.risks.map(bullet),
  ].join("\n");
}

export function productToText(product: DigitalProduct): string {
  return [
    `${product.productTitle} (${product.productType})`,
    "",
    line("Cover headline", product.coverCopy.headline),
    line("Cover subheadline", product.coverCopy.subheadline),
    ...product.coverCopy.bullets.map(bullet),
    "",
    "Outline",
    ...product.outline.map((section, index) => `${index + 1}. ${section.section} — ${section.detail}`),
    "",
    "Sample section",
    product.sampleChapter,
    "",
    line("Suggested price", product.priceSuggestion.price),
    line("Why", product.priceSuggestion.rationale),
    "",
    "Launch checklist",
    ...product.launchChecklist.map(bullet),
  ].join("\n");
}

export function pageToText(page: LandingPage): string {
  return [
    page.pageTitle,
    line("Meta description", page.metaDescription),
    "",
    `Hero: ${page.hero.headline}`,
    page.hero.subheadline,
    line("Call to action", page.hero.cta),
    line("Social proof note", page.hero.socialProofNote),
    "",
    ...page.sections.flatMap((section) => [
      section.heading,
      section.body,
      ...(section.bullets?.map(bullet) ?? []),
      "",
    ]),
    "FAQs",
    ...page.faq.map((item) => `Q: ${item.question}\nA: ${item.answer}`),
    "",
    line("Design direction", page.colorMood),
    line("Footer", page.footer),
  ].join("\n");
}

export function kitToText(kit: MarketingKit): string {
  return [
    "Marketing kit",
    "",
    "Strategy",
    kit.strategy,
    "",
    "Channels",
    ...kit.channels.map((channel) =>
      `${channel.channel} (${channel.cadence}) — ${channel.why}`,
    ),
    "",
    "Posts",
    ...kit.posts.map(
      (post) =>
        `${post.channel}\n${post.caption}\n${post.hashtags.join(" ")}\nCTA: ${post.cta}`,
    ),
    "",
    "Ads",
    ...kit.adCopy.map(
      (ad) => `${ad.platform}\n${ad.headline}\n${ad.body}\nCTA: ${ad.cta}`,
    ),
    "",
    `Video script (${kit.videoScript.duration})`,
    ...kit.videoScript.beats.map(
      (beat) => `${beat.time} — ${beat.scene}\n${beat.voiceover}`,
    ),
    "",
    "Emails",
    ...kit.emailSequence.map(
      (email) => `Subject: ${email.subject}\nPreview: ${email.preview}\n${email.body}`,
    ),
  ].join("\n");
}

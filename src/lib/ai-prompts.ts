import "server-only";
import type { JsonSchema } from "./ai";

/**
 * Joins two schemas into one.
 *
 * A tool used to answer in two steps, and the second step needed the first
 * one's answer as its input. That cost two provider calls and, on the free
 * tier, two rate limit windows. Joining the schemas lets one answer carry
 * the whole result, which is one call and one window.
 */
function mergeSchemas(a: JsonSchema, b: JsonSchema): JsonSchema {
  return {
    type: "object",
    properties: {
      ...((a.properties ?? {}) as Record<string, unknown>),
      ...((b.properties ?? {}) as Record<string, unknown>),
    },
    required: [...((a.required ?? []) as string[]), ...((b.required ?? []) as string[])],
  };
}

/** Joins two system prompts into one. */
function mergeSystems(a: string, b: string): string {
  return `${a}\n\n${b}`;
}

export type IdeaInput = {
  skills: string;
  interests: string;
  budget: string;
  time: string;
  market?: string;
};

export type IdeaCore = {
  name: string;
  tagline: string;
  description: string;
  targetCustomers: string;
  monetization: string[];
  competition: string;
  firstSteps: string[];
  difficulty: "low" | "medium" | "high";
  estimatedMonthlyRevenue: string;
  timeToFirstSale: string;
};

export type IdeaPlaybook = {
  startupCost: { total: string; items: string[] };
  sevenDayPlan: string[];
  firstTenCustomers: string[];
  freeTools: string[];
  profitMargins: {
    grossMargin: string;
    netMargin: string;
    monthlyExpenses: string[];
    note: string;
  };
  risks: string[];
  competitorAnalysis: { competitors: string[]; yourEdge: string };
  validationStrategy: { steps: string[]; successCriteria: string; spendLimit: string };
  differentiation: string[];
  revenueRealityCheck: string;
};

export type Idea = IdeaCore & IdeaPlaybook;

const ideaCoreSchema: JsonSchema = {
  type: "object",
  properties: {
    name: { type: "string" },
    tagline: { type: "string" },
    description: { type: "string" },
    targetCustomers: { type: "string" },
    monetization: { type: "array", items: { type: "string" } },
    competition: { type: "string" },
    firstSteps: { type: "array", items: { type: "string" } },
    difficulty: { type: "string", enum: ["low", "medium", "high"] },
    estimatedMonthlyRevenue: { type: "string" },
    timeToFirstSale: { type: "string" },
  },
  required: [
    "name",
    "tagline",
    "description",
    "targetCustomers",
    "monetization",
    "competition",
    "firstSteps",
    "difficulty",
    "estimatedMonthlyRevenue",
    "timeToFirstSale",
  ],
};

const ideaPlaybookSchema: JsonSchema = {
  type: "object",
  properties: {
    startupCost: {
      type: "object",
      properties: {
        total: { type: "string" },
        items: { type: "array", items: { type: "string" } },
      },
      required: ["total", "items"],
    },
    sevenDayPlan: { type: "array", items: { type: "string" } },
    firstTenCustomers: { type: "array", items: { type: "string" } },
    freeTools: { type: "array", items: { type: "string" } },
    profitMargins: {
      type: "object",
      properties: {
        grossMargin: { type: "string" },
        netMargin: { type: "string" },
        monthlyExpenses: { type: "array", items: { type: "string" } },
        note: { type: "string" },
      },
      required: ["grossMargin", "netMargin", "monthlyExpenses", "note"],
    },
    risks: { type: "array", items: { type: "string" } },
    competitorAnalysis: {
      type: "object",
      properties: {
        competitors: { type: "array", items: { type: "string" } },
        yourEdge: { type: "string" },
      },
      required: ["competitors", "yourEdge"],
    },
    validationStrategy: {
      type: "object",
      properties: {
        steps: { type: "array", items: { type: "string" } },
        successCriteria: { type: "string" },
        spendLimit: { type: "string" },
      },
      required: ["steps", "successCriteria", "spendLimit"],
    },
    differentiation: { type: "array", items: { type: "string" } },
    revenueRealityCheck: { type: "string" },
  },
  required: [
    "startupCost",
    "sevenDayPlan",
    "firstTenCustomers",
    "freeTools",
    "profitMargins",
    "risks",
    "competitorAnalysis",
    "validationStrategy",
    "differentiation",
    "revenueRealityCheck",
  ],
};

const IDEA_CORE_SYSTEM =
  "You are a pragmatic business strategist who has launched and run small online businesses in India. You produce concrete, viable business ideas for people starting from modest budgets. Every number must be a realistic estimate in INR based on typical Indian market prices, never an optimistic fantasy, and revenue figures must always be described as estimates or ranges that depend on execution, never as guaranteed income. Be specific and commercially realistic; never pad with generic filler. Keep the complete JSON object under 2200 characters: the description under 35 words and every other string under 20 words. Reply with JSON only.";

const IDEA_PLAYBOOK_SYSTEM =
  "You are a hands-on business coach who writes short, practical launch playbooks for Indian solo founders. Numbers are realistic INR estimates, never guarantees. Be specific and never pad with filler. Keep the complete JSON object under 4200 characters: each array item to one short clause of at most 14 words, and every other string under 20 words. Reply with JSON only.";

const ideaCombinedSchema = mergeSchemas(ideaCoreSchema, ideaPlaybookSchema);

const IDEA_COMBINED_SYSTEM =
  "You are a pragmatic business strategist who has launched and run small online businesses in India. You produce concrete, viable business ideas for people starting from modest budgets. Every number must be a realistic estimate in INR based on typical Indian market prices, never an optimistic fantasy, and revenue figures must always be described as estimates or ranges that depend on execution, never as guaranteed income. You write short, practical launch playbooks for solo founders. Be specific and never pad with generic filler. Keep the complete JSON object under 6000 characters: each array item to one short clause of at most 14 words, every other string under 20 words, and the description under 35 words. Reply with JSON only.";

export const ideasPrompt = {
  /** The whole idea and playbook in one answer. */
  combined: {
    system: IDEA_COMBINED_SYSTEM,
    schema: ideaCombinedSchema,
    build(input: IdeaInput): string {
      return [
        `Generate one business idea and its launch playbook.`,
        `Skills: ${input.skills || "not specified"}`,
        `Interests: ${input.interests || "not specified"}`,
        `Monthly budget: ${input.budget || "not specified"}`,
        `Hours available per week: ${input.time || "not specified"}`,
        `Preferred market: ${input.market || "any"}`,
        `The idea must be genuinely launchable with that budget and time.`,
        `Requirements (every item must be a single string in the matching array):`,
        `- monetization: 3 short pricing or revenue lines.`,
        `- firstSteps: 3 short steps to start.`,
        `- estimatedMonthlyRevenue: a conservative INR range assuming modest early traction, phrased as an estimate, for example "Est. INR 8,000-20,000 per month once 10 customers are active".`,
        `- competition: who already serves these customers and how.`,
        `- startupCost: a realistic total in INR plus 3 to 4 line items, each written as "Item, INR amount".`,
        `- sevenDayPlan: exactly 7 strings, one per day, each written as "Day N, focus: action; action".`,
        `- firstTenCustomers: exactly 10 strings, each written as "Step N, Channel: specific action that reaches one customer".`,
        `- freeTools: 4 to 5 strings, each written as "Purpose: free tool, free tool".`,
        `- profitMargins: grossMargin and netMargin as realistic ranges, monthlyExpenses strings written as "Expense, INR amount per month", and a short note on what drives margin.`,
        `- risks: 3 to 4 strings, each written as "Risk, impact; mitigate by X".`,
        `- competitorAnalysis.competitors: 3 strings naming real competitor types, each written as "Name, strength; weakness".`,
        `- competitorAnalysis.yourEdge: the specific edge this business can own.`,
        `- validationStrategy.steps: 3 to 4 cheap steps to test demand before spending money.`,
        `- validationStrategy.successCriteria: the go or no-go signal, and spendLimit: the maximum INR to spend on validation.`,
        `- differentiation: exactly 3 strings, each a specific way this business stands out.`,
        `- revenueRealityCheck: two short sentences on what must happen for the estimated range to be reached and what could make it lower.`,
      ].join("\n");
    },
  },
  core: {
    system: IDEA_CORE_SYSTEM,
    schema: ideaCoreSchema,
    build(input: IdeaInput): string {
      return [
        `Generate one business idea.`,
        `Skills: ${input.skills || "not specified"}`,
        `Interests: ${input.interests || "not specified"}`,
        `Monthly budget: ${input.budget || "not specified"}`,
        `Hours available per week: ${input.time || "not specified"}`,
        `Preferred market: ${input.market || "any"}`,
        `The idea must be genuinely launchable with that budget and time.`,
        `- monetization: 3 short pricing or revenue lines.`,
        `- firstSteps: 3 short steps to start.`,
        `- estimatedMonthlyRevenue: a conservative INR range assuming modest early traction, phrased as an estimate, for example "Est. INR 8,000-20,000 per month once 10 customers are active".`,
        `- competition: who already serves these customers and how.`,
      ].join("\n");
    },
  },
  playbook: {
    system: IDEA_PLAYBOOK_SYSTEM,
    schema: ideaPlaybookSchema,
    build(core: IdeaCore, input: IdeaInput): string {
      return [
        `Write the launch playbook for this business idea.`,
        `Name: ${core.name}`,
        `Tagline: ${core.tagline}`,
        `Description: ${core.description}`,
        `Target customers: ${core.targetCustomers}`,
        `Monetization: ${core.monetization.join("; ")}`,
        `Monthly budget: ${input.budget || "not specified"}`,
        `Hours available per week: ${input.time || "not specified"}`,
        `Market: ${input.market || "any"}`,
        `Requirements (every item must be a single string in the matching array):`,
        `- startupCost: a realistic total in INR plus 3 to 4 line items, each written as "Item, INR amount".`,
        `- sevenDayPlan: exactly 7 strings, one per day, each written as "Day N, focus: action; action".`,
        `- firstTenCustomers: exactly 10 strings, each written as "Step N, Channel: specific action that reaches one customer".`,
        `- freeTools: 4 to 5 strings, each written as "Purpose: free tool, free tool".`,
        `- profitMargins: grossMargin and netMargin as realistic ranges, monthlyExpenses strings written as "Expense, INR amount per month", and a short note on what drives margin.`,
        `- risks: 3 to 4 strings, each written as "Risk, impact; mitigate by X".`,
        `- competitorAnalysis.competitors: 3 strings naming real competitor types, each written as "Name, strength; weakness".`,
        `- competitorAnalysis.yourEdge: the specific edge this business can own.`,
        `- validationStrategy.steps: 3 to 4 cheap steps to test demand before spending money.`,
        `- validationStrategy.successCriteria: the go or no-go signal, and spendLimit: the maximum INR to spend on validation.`,
        `- differentiation: exactly 3 strings, each a specific way this business stands out.`,
        `- revenueRealityCheck: two short sentences on what must happen for the estimated range to be reached and what could make it lower.`,
      ].join("\n");
    },
  },
};

export type BusinessPlanCore = {
  executiveSummary: string;
  businessModel: string;
  brandName: string;
  brandTagline: string;
  logoConcept: string;
  pricingStrategy: { tier: string; price: string; includes: string[] }[];
  launchRoadmap: { phase: string; weeks: string; tasks: string[] }[];
  targetMarket: string;
  keyMetrics: { metric: string; target: string }[];
  risks: string[];
};

export type BusinessPlan = BusinessPlanCore & {
  dayByDayLaunchPlan: { day: string; action: string; doneWhen: string }[];
};

const businessPlanCoreSchema: JsonSchema = {
  type: "object",
  properties: {
    executiveSummary: { type: "string" },
    businessModel: { type: "string" },
    brandName: { type: "string" },
    brandTagline: { type: "string" },
    logoConcept: { type: "string" },
    pricingStrategy: {
      type: "array",
      items: {
        type: "object",
        properties: {
          tier: { type: "string" },
          price: { type: "string" },
          includes: { type: "array", items: { type: "string" } },
        },
        required: ["tier", "price", "includes"],
      },
    },
    launchRoadmap: {
      type: "array",
      items: {
        type: "object",
        properties: {
          phase: { type: "string" },
          weeks: { type: "string" },
          tasks: { type: "array", items: { type: "string" } },
        },
        required: ["phase", "weeks", "tasks"],
      },
    },
    targetMarket: { type: "string" },
    keyMetrics: {
      type: "array",
      items: {
        type: "object",
        properties: { metric: { type: "string" }, target: { type: "string" } },
        required: ["metric", "target"],
      },
    },
    risks: { type: "array", items: { type: "string" } },
  },
  required: [
    "executiveSummary",
    "businessModel",
    "brandName",
    "brandTagline",
    "logoConcept",
    "pricingStrategy",
    "launchRoadmap",
    "targetMarket",
    "keyMetrics",
    "risks",
  ],
};

const dayByDaySchema: JsonSchema = {
  type: "object",
  properties: {
    dayByDayLaunchPlan: {
      type: "array",
      items: {
        type: "object",
        properties: {
          day: { type: "string" },
          action: { type: "string" },
          doneWhen: { type: "string" },
        },
        required: ["day", "action", "doneWhen"],
      },
    },
  },
  required: ["dayByDayLaunchPlan"],
};

const businessPlanCombinedSchema = mergeSchemas(
  businessPlanCoreSchema,
  dayByDaySchema,
);

const BUSINESS_PLAN_COMBINED_SYSTEM =
  "You are a business architect who turns an idea into a launchable plan. Every recommendation must be concrete and consistent with the idea details you are given, including the stated budget, hours available and startup cost. Prices and costs are in INR. Revenue and profit figures are estimates that depend on execution, never guaranteed income. You also write short daily actions for solo founders, and each day must fit a normal week of work and end with a checkable outcome. Keep the complete JSON object under 5200 characters: every string under 22 words and each array item to one short clause. Reply with JSON only.";

export const businessPlanPrompt = {
  /** The whole plan, including the day-by-day launch plan, in one answer. */
  combined: {
    system: BUSINESS_PLAN_COMBINED_SYSTEM,
    schema: businessPlanCombinedSchema,
    build(idea: string, context?: string): string {
      return [
        `Turn this business idea into a complete business plan:\n\n${idea}`,
        context ? `\n\nDetails from the idea generator to stay consistent with:\n${context}` : "",
        `Requirements:`,
        `- executiveSummary, businessModel, brandName, brandTagline and logoConcept: short and specific.`,
        `- pricingStrategy: 2 to 3 tiers, each with a tier name, a price in INR and the inclusions.`,
        `- launchRoadmap: 2 to 3 phases, each with a phase name, the weeks it covers and its tasks.`,
        `- targetMarket and keyMetrics: 2 to 3 metrics, each with a metric and a realistic target.`,
        `- risks: 3 short risks.`,
        `- dayByDayLaunchPlan: exactly 14 entries, Day 1 through Day 14. Each day has one action of at most 16 words and one "doneWhen" outcome of at most 12 words.`,
      ].join("\n");
    },
  },
  core: {
    system:
      "You are a business architect who turns an idea into a launchable plan. Every recommendation must be concrete and consistent with the idea details you are given, including the stated budget, hours available and startup cost. Prices and costs are in INR. Revenue and profit figures are estimates that depend on execution, never guaranteed income. Keep the complete JSON object under 3200 characters: every string under 22 words and each array item to one short clause. Reply with JSON only.",
    schema: businessPlanCoreSchema,
    build(idea: string, context?: string): string {
      return [
        `Turn this business idea into a complete business plan:\n\n${idea}`,
        context ? `\n\nDetails from the idea generator to stay consistent with:\n${context}` : "",
      ].join("");
    },
  },
  dayByDay: {
    system:
      "You are a launch coach who writes short daily actions for solo founders. Each day must fit a normal week of work and end with a checkable outcome. Reply with JSON only.",
    schema: dayByDaySchema,
    build(core: BusinessPlanCore, idea: string): string {
      return [
        `Write the 14-day launch plan for this business.`,
        `Business: ${core.brandName}, ${core.brandTagline}`,
        `Brand: ${core.businessModel}`,
        `Idea: ${idea}`,
        `Return exactly 14 entries, Day 1 through Day 14. Each day has one action of at most 16 words and one "doneWhen" outcome of at most 12 words.`,
      ].join("\n");
    },
  },
};

export type DigitalProductConcept = {
  productType: string;
  productTitle: string;
  outline: { section: string; detail: string }[];
  coverCopy: { headline: string; subheadline: string; bullets: string[] };
  priceSuggestion: { price: string; rationale: string };
};

export type DigitalProductContent = {
  sampleChapter: string;
  launchChecklist: string[];
};

export type DigitalProduct = DigitalProductConcept & DigitalProductContent;

const digitalProductConceptSchema: JsonSchema = {
  type: "object",
  properties: {
    productType: { type: "string" },
    productTitle: { type: "string" },
    outline: {
      type: "array",
      items: {
        type: "object",
        properties: { section: { type: "string" }, detail: { type: "string" } },
        required: ["section", "detail"],
      },
    },
    coverCopy: {
      type: "object",
      properties: {
        headline: { type: "string" },
        subheadline: { type: "string" },
        bullets: { type: "array", items: { type: "string" } },
      },
      required: ["headline", "subheadline", "bullets"],
    },
    priceSuggestion: {
      type: "object",
      properties: { price: { type: "string" }, rationale: { type: "string" } },
      required: ["price", "rationale"],
    },
  },
  required: ["productType", "productTitle", "outline", "coverCopy", "priceSuggestion"],
};

const digitalProductContentSchema: JsonSchema = {
  type: "object",
  properties: {
    sampleChapter: { type: "string" },
    launchChecklist: { type: "array", items: { type: "string" } },
  },
  required: ["sampleChapter", "launchChecklist"],
};

const DIGITAL_PRODUCT_SYSTEM =
  "You are a digital product strategist and copywriter. You design ebooks, templates, guides and planners that a solo creator can actually produce and sell. All prices must be written in Indian rupees using the INR symbol (for example INR 499 or ₹499), never in dollars or other currencies. Reply with JSON only.";

const digitalProductCombinedSchema = mergeSchemas(
  digitalProductConceptSchema,
  digitalProductContentSchema,
);

const DIGITAL_PRODUCT_COMBINED_SYSTEM =
  "You are a digital product strategist and copywriter. You design ebooks, templates, guides and planners that a solo creator can actually produce and sell, and you write the sample content and launch checklist for them. All prices must be written in Indian rupees using the INR symbol (for example INR 499 or ₹499), never in dollars or other currencies. Keep the complete JSON object under 3600 characters. Reply with JSON only.";

export const digitalProductPrompt = {
  /** The whole product, with its sample content, in one answer. */
  combined: {
    system: DIGITAL_PRODUCT_COMBINED_SYSTEM,
    schema: digitalProductCombinedSchema,
    build(topic: string, productType: string): string {
      return [
        `Create a digital product.`,
        `Topic: ${topic}`,
        `Product type: ${productType}`,
        `The price suggestion must be in INR, realistic for an Indian creator, and explain why that price fits the format.`,
        `The outline must have 5 to 7 sections, each with a short title and one line of detail.`,
        `The sample chapter must be real, usable sample content of at least 120 words, not a description of a chapter.`,
        `The launch checklist must have 5 to 7 short, concrete steps.`,
      ].join("\n");
    },
  },
  concept: {
    system: DIGITAL_PRODUCT_SYSTEM,
    schema: digitalProductConceptSchema,
    build(topic: string, productType: string): string {
      return [
        `Create a digital product.`,
        `Topic: ${topic}`,
        `Product type: ${productType}`,
        `The price suggestion must be in INR, realistic for an Indian creator, and explain why that price fits the format.`,
        `The outline must have 5 to 7 sections, each with a short title and one line of detail.`,
      ].join("\n");
    },
  },
  content: {
    system: DIGITAL_PRODUCT_SYSTEM,
    schema: digitalProductContentSchema,
    build(concept: DigitalProductConcept, topic: string): string {
      return [
        `Write the sample content and launch checklist for this digital product.`,
        `Topic: ${topic}`,
        `Product: ${concept.productTitle} (${concept.productType})`,
        `Outline: ${concept.outline.map((s) => s.section).join(", ")}`,
        `The sample chapter must be real, usable sample content of at least 120 words, not a description of a chapter.`,
        `The launch checklist must have 5 to 7 short, concrete steps.`,
      ].join("\n");
    },
  },
};

export type LandingPageCore = {
  pageTitle: string;
  metaDescription: string;
  hero: { headline: string; subheadline: string; cta: string; socialProofNote: string };
  sections: { heading: string; body: string; bullets?: string[] }[];
};

export type LandingPageFinish = {
  faq: { question: string; answer: string }[];
  footer: string;
  colorMood: string;
};

export type LandingPage = LandingPageCore & LandingPageFinish;

const landingPageCoreSchema: JsonSchema = {
  type: "object",
  properties: {
    pageTitle: { type: "string" },
    metaDescription: { type: "string" },
    hero: {
      type: "object",
      properties: {
        headline: { type: "string" },
        subheadline: { type: "string" },
        cta: { type: "string" },
        socialProofNote: { type: "string" },
      },
      required: ["headline", "subheadline", "cta", "socialProofNote"],
    },
    sections: {
      type: "array",
      items: {
        type: "object",
        properties: {
          heading: { type: "string" },
          body: { type: "string" },
          bullets: { type: "array", items: { type: "string" } },
        },
        required: ["heading", "body"],
      },
    },
  },
  required: ["pageTitle", "metaDescription", "hero", "sections"],
};

const landingPageFinishSchema: JsonSchema = {
  type: "object",
  properties: {
    faq: {
      type: "array",
      items: {
        type: "object",
        properties: { question: { type: "string" }, answer: { type: "string" } },
        required: ["question", "answer"],
      },
    },
    footer: { type: "string" },
    colorMood: { type: "string" },
  },
  required: ["faq", "footer", "colorMood"],
};

const LANDING_PAGE_SYSTEM =
  "You are a conversion-focused landing page writer. Copy must be specific to the offer, never filler. Reply with JSON only.";

const landingPageCombinedSchema = mergeSchemas(
  landingPageCoreSchema,
  landingPageFinishSchema,
);

const LANDING_PAGE_COMBINED_SYSTEM =
  "You are a conversion-focused landing page writer. Copy must be specific to the offer, never filler. You write the headline, sections and FAQs for the page. Keep the complete JSON object under 2800 characters. Reply with JSON only.";

export const landingPagePrompt = {
  /** The whole page, with its FAQs, in one answer. */
  combined: {
    system: LANDING_PAGE_COMBINED_SYSTEM,
    schema: landingPageCombinedSchema,
    build(business: string): string {
      return [
        `Write the landing page for this business:\n\n${business}`,
        `Write 3 to 4 sections with a specific heading and short body.`,
        `Write 4 FAQ questions with answers a real buyer would ask, one short footer line, and a colorMood that names two suitable colours and a tone in a few words.`,
      ].join("\n");
    },
  },
  core: {
    system: LANDING_PAGE_SYSTEM,
    schema: landingPageCoreSchema,
    build(business: string): string {
      return [
        `Write the landing page for this business:\n\n${business}`,
        `Write 3 to 4 sections with a specific heading and short body.`,
      ].join("\n");
    },
  },
  finish: {
    system: LANDING_PAGE_SYSTEM,
    schema: landingPageFinishSchema,
    build(core: LandingPageCore, business: string): string {
      return [
        `Finish the landing page for this business:\n\n${business}`,
        `Page title: ${core.pageTitle}`,
        `Headline: ${core.hero.headline}`,
        `Sections: ${core.sections.map((s) => s.heading).join(", ")}`,
        `Write 4 FAQ questions with answers a real buyer would ask, one short footer line, and a colorMood that names two suitable colours and a tone in a few words.`,
      ].join("\n");
    },
  },
};

export type MarketingStrategy = {
  strategy: string;
  channels: { channel: string; why: string; cadence: string }[];
};

export type MarketingCreative = {
  posts: { channel: string; caption: string; hashtags: string[]; cta: string }[];
  adCopy: { platform: string; headline: string; body: string; cta: string }[];
  videoScript: { duration: string; beats: { time: string; scene: string; voiceover: string }[] };
  emailSequence: { subject: string; preview: string; body: string }[];
};

export type MarketingKit = MarketingStrategy & MarketingCreative;

const marketingStrategySchema: JsonSchema = {
  type: "object",
  properties: {
    strategy: { type: "string" },
    channels: {
      type: "array",
      items: {
        type: "object",
        properties: {
          channel: { type: "string" },
          why: { type: "string" },
          cadence: { type: "string" },
        },
        required: ["channel", "why", "cadence"],
      },
    },
  },
  required: ["strategy", "channels"],
};

const marketingCreativeSchema: JsonSchema = {
  type: "object",
  properties: {
    posts: {
      type: "array",
      items: {
        type: "object",
        properties: {
          channel: { type: "string" },
          caption: { type: "string" },
          hashtags: { type: "array", items: { type: "string" } },
          cta: { type: "string" },
        },
        required: ["channel", "caption", "hashtags", "cta"],
      },
    },
    adCopy: {
      type: "array",
      items: {
        type: "object",
        properties: {
          platform: { type: "string" },
          headline: { type: "string" },
          body: { type: "string" },
          cta: { type: "string" },
        },
        required: ["platform", "headline", "body", "cta"],
      },
    },
    videoScript: {
      type: "object",
      properties: {
        duration: { type: "string" },
        beats: {
          type: "array",
          items: {
            type: "object",
            properties: {
              time: { type: "string" },
              scene: { type: "string" },
              voiceover: { type: "string" },
            },
            required: ["time", "scene", "voiceover"],
          },
        },
      },
      required: ["duration", "beats"],
    },
    emailSequence: {
      type: "array",
      items: {
        type: "object",
        properties: {
          subject: { type: "string" },
          preview: { type: "string" },
          body: { type: "string" },
        },
        required: ["subject", "preview", "body"],
      },
    },
  },
  required: ["posts", "adCopy", "videoScript", "emailSequence"],
};

const MARKETING_SYSTEM =
  "You are a performance marketing strategist. Copy must be platform-native, specific and free of clichés. When you mention a price or budget, write it in Indian rupees (INR or ₹), never in dollars. Reply with JSON only.";

const marketingCombinedSchema = mergeSchemas(
  marketingStrategySchema,
  marketingCreativeSchema,
);

const MARKETING_COMBINED_SYSTEM =
  "You are a performance marketing strategist. Copy must be platform-native, specific and free of clichés. You plan the channels and then write the posts, ads, video script and emails for the campaign. When you mention a price or budget, write it in Indian rupees (INR or ₹), never in dollars. Keep the complete JSON object under 6000 characters. Reply with JSON only.";

export const marketingPrompt = {
  /** The whole campaign, strategy and creative together, in one answer. */
  combined: {
    system: MARKETING_COMBINED_SYSTEM,
    schema: marketingCombinedSchema,
    build(business: string, focus: string): string {
      return [
        `Build the marketing campaign for this business:\n\n${business}`,
        `\n\nFocus on: ${focus || "launch awareness and first sales"}`,
        `Choose 3 channels and explain why each one fits this business, with a realistic posting cadence.`,
        `Write 2 posts, 2 ads, a videoScript with a duration and its beats, and 3 emails with a subject, a preview line and a real body.`,
      ].join("\n");
    },
  },
  strategy: {
    system: MARKETING_SYSTEM,
    schema: marketingStrategySchema,
    build(business: string, focus: string): string {
      return [
        `Build the marketing strategy for this business:\n\n${business}`,
        `\n\nFocus on: ${focus || "launch awareness and first sales"}`,
        `Choose 3 channels and explain why each one fits this business, with a realistic posting cadence.`,
      ].join("\n");
    },
  },
  creative: {
    system: MARKETING_SYSTEM,
    schema: marketingCreativeSchema,
    build(strategy: MarketingStrategy, business: string): string {
      return [
        `Write the campaign creative for this business:\n\n${business}`,
        `Strategy: ${strategy.strategy}`,
        `Channels: ${strategy.channels.map((c) => c.channel).join(", ")}`,
        `The videoScript must contain a duration and a beats array; each beat has a time, a scene and a voiceover.`,
        `The emailSequence must contain 3 emails with a subject, a preview line and a real body.`,
      ].join("\n");
    },
  },
};

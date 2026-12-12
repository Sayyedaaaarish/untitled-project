import "server-only";
import type { JsonSchema } from "./ai";

export type IdeaInput = {
  skills: string;
  interests: string;
  budget: string;
  time: string;
  market?: string;
};

export type Idea = {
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

const ideaSchema: JsonSchema = {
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

export const ideasPrompt = {
  system:
    "You are a pragmatic business strategist. You generate concrete, viable online business ideas for people starting from modest budgets. Be specific and commercially realistic; never pad with generic filler. Reply with JSON only.",
  schema: ideaSchema,
  build(input: IdeaInput): string {
    return [
      `Generate one business idea.`,
      `Skills: ${input.skills || "not specified"}`,
      `Interests: ${input.interests || "not specified"}`,
      `Monthly budget: ${input.budget || "not specified"}`,
      `Hours available per week: ${input.time || "not specified"}`,
      `Preferred market: ${input.market || "any"}`,
      `The idea must be launchable with that budget and time. Estimate monthly revenue as a realistic range in INR.`,
    ].join("\n");
  },
};

export type BusinessPlan = {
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

const businessPlanSchema: JsonSchema = {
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

export const businessPlanPrompt = {
  system:
    "You are a business architect who turns an idea into a launchable plan. Every recommendation must be concrete. Prices are in INR. Reply with JSON only.",
  schema: businessPlanSchema,
  build(idea: string): string {
    return `Turn this business idea into a complete business plan:\n\n${idea}`;
  },
};

export type DigitalProduct = {
  productType: string;
  productTitle: string;
  outline: { section: string; detail: string }[];
  sampleChapter: string;
  coverCopy: { headline: string; subheadline: string; bullets: string[] };
  priceSuggestion: { price: string; rationale: string };
  launchChecklist: string[];
};

const digitalProductSchema: JsonSchema = {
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
    sampleChapter: { type: "string" },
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
    launchChecklist: { type: "array", items: { type: "string" } },
  },
  required: [
    "productType",
    "productTitle",
    "outline",
    "sampleChapter",
    "coverCopy",
    "priceSuggestion",
    "launchChecklist",
  ],
};

export const digitalProductPrompt = {
  system:
    "You are a digital product strategist and copywriter. You design ebooks, templates, guides and planners that a solo creator can actually produce and sell. Reply with JSON only.",
  schema: digitalProductSchema,
  build(topic: string, productType: string): string {
    return `Create a digital product.\nTopic: ${topic}\nProduct type: ${productType}`;
  },
};

export type LandingPage = {
  pageTitle: string;
  metaDescription: string;
  hero: { headline: string; subheadline: string; cta: string; socialProofNote: string };
  sections: { heading: string; body: string; bullets?: string[] }[];
  faq: { question: string; answer: string }[];
  footer: string;
  colorMood: string;
};

const landingPageSchema: JsonSchema = {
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
  required: ["pageTitle", "metaDescription", "hero", "sections", "faq", "footer", "colorMood"],
};

export const landingPagePrompt = {
  system:
    "You are a conversion-focused landing page writer. Copy must be specific to the offer, never filler. Reply with JSON only.",
  schema: landingPageSchema,
  build(business: string): string {
    return `Write the landing page for this business:\n\n${business}`;
  },
};

export type MarketingKit = {
  strategy: string;
  channels: { channel: string; why: string; cadence: string }[];
  posts: { channel: string; caption: string; hashtags: string[]; cta: string }[];
  adCopy: { platform: string; headline: string; body: string; cta: string }[];
  videoScript: { duration: string; beats: { time: string; scene: string; voiceover: string }[] };
  emailSequence: { subject: string; preview: string; body: string }[];
};

const marketingKitSchema: JsonSchema = {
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
  required: ["strategy", "channels", "posts", "adCopy", "videoScript", "emailSequence"],
};

export const marketingPrompt = {
  system:
    "You are a performance marketing strategist. Copy is platform-native, specific and free of clichés. Reply with JSON only.",
  schema: marketingKitSchema,
  build(business: string, focus: string): string {
    return `Build a marketing kit for this business:\n\n${business}\n\nFocus on: ${focus || "launch awareness and first sales"}`;
  },
};

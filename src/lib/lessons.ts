export type Lesson = {
  slug: string;
  title: string;
  category: "Entrepreneurship" | "Sales" | "Marketing" | "Finance" | "Operations";
  minutes: number;
  summary: string;
  steps: { heading: string; body: string }[];
  action: string;
};

export const LESSONS: Lesson[] = [
  {
    slug: "validate-before-you-build",
    title: "Validate an idea before you build anything",
    category: "Entrepreneurship",
    minutes: 12,
    summary:
      "Test whether anyone will pay before you spend a month building. The cheapest validation is a conversation, not a landing page.",
    steps: [
      {
        heading: "Write the one-sentence offer",
        body: "“I help [specific person] achieve [specific result] in [timeframe] for [price].” If you cannot write it without jargon, you cannot sell it yet.",
      },
      {
        heading: "Find 15 people who could buy",
        body: "Look for people who already spend money or time on the problem. Communities, forums, local groups and direct outreach all work. Ten is enough to start; twenty is better.",
      },
      {
        heading: "Ask what they do today",
        body: "Not “would you buy this?” — people say yes to hypotheticals. Ask what they currently do to solve it, what it costs them, and why the current way is not enough.",
      },
      {
        heading: "Ask for money, not feedback",
        body: "“I am building this at ₹X. Would you pay ₹X for it?” A payment, even a small one, is the only real signal. Feedback is not validation.",
      },
      {
        heading: "Read the answers",
        body: "If everyone loves it and nobody pays, you have a compliment, not a business. Narrow the audience, sharpen the result, and test again.",
      },
    ],
    action: "Today: write your one-sentence offer and list 15 people you could message.",
  },
  {
    slug: "price-your-first-service",
    title: "Price your first service without guessing",
    category: "Finance",
    minutes: 10,
    summary:
      "Set a starting price from the value of the outcome and the cost of doing the work, then raise it as evidence builds.",
    steps: [
      {
        heading: "Start from the outcome",
        body: "What is one result worth to the buyer? If a saved month of effort is worth ₹10,000 to them, a fee of ₹3,000 for the same result is a bargain, not a steal.",
      },
      {
        heading: "Price against alternatives",
        body: "Your alternative is doing nothing, doing it badly, or hiring a bigger provider. Price below the cost of the real alternative for your first clients, and above your own time cost.",
      },
      {
        heading: "Set a floor",
        body: "Calculate hours × your minimum hourly rate. Never go below it. If a project is priced under your floor, change scope, not price.",
      },
      {
        heading: "Raise the price after every third client",
        body: "Keep a record of what you charged and the outcome you delivered. When you can show the result, the next price goes up.",
      },
    ],
    action: "Today: write your minimum hourly rate and your first package price.",
  },
  {
    slug: "cold-outreach-that-works",
    title: "Write outreach people actually reply to",
    category: "Sales",
    minutes: 9,
    summary:
      "Short, specific and about them. Cold messages that read like a template get ignored; messages tied to a real observation get answered.",
    steps: [
      {
        heading: "Mention something real",
        body: "Reference their business, their post or their product. One genuine detail separates you from the hundred identical messages in their inbox.",
      },
      {
        heading: "Lead with their problem",
        body: "Say what you noticed they are trying to do and where it is going wrong. Never open with your own offer.",
      },
      {
        heading: "Make the ask small",
        body: "“Is it okay if I send you a two-minute idea?” or “Worth a 15-minute call next Tuesday?” A small ask gets answered; a big one gets ignored.",
      },
      {
        heading: "One follow-up, then stop",
        body: "Send one follow-up three days later with a new detail attached. If there is no reply, close the loop and move on.",
      },
    ],
    action: "Today: write three outreach messages, each with a specific personal detail.",
  },
  {
    slug: "launch-a-digital-product",
    title: "Launch a digital product in two weeks",
    category: "Marketing",
    minutes: 14,
    summary:
      "A product does not sell itself on the day you finish it. Build it, then sell it deliberately for two focused weeks.",
    steps: [
      {
        heading: "Week 1: build the minimum",
        body: "One deliverable that solves one problem completely. Cut every chapter, section and bonus that does not serve that problem.",
      },
      {
        heading: "Prepare three sales assets",
        body: "A sales page, a checkout link and five example posts. You cannot launch on the day you finish building; you launch when the buying path is ready.",
      },
      {
        heading: "Week 2: talk to people every day",
        body: "Twenty direct conversations a week beat a month of posting. Each conversation should end with a clear next step.",
      },
      {
        heading: "Ship the first version, price it low",
        body: "Charge roughly a third of what you think it is worth to get the first ten buyers and the reviews that follow them.",
      },
      {
        heading: "Raise the price and improve",
        body: "After ten sales and ten reviews, raise the price by 30% and remove the most requested feature. Repeat.",
      },
    ],
    action: "Today: list the one problem your product solves completely.",
  },
  {
    slug: "know-your-numbers",
    title: "Know your numbers every week",
    category: "Finance",
    minutes: 11,
    summary:
      "Revenue, expenses and profit are three different numbers. Track them weekly, in whole units, without rounding away the truth.",
    steps: [
      {
        heading: "Separate actuals from plans",
        body: "Never mix a projection with a real figure on the same line. Actuals come from money that moved; projections come from what you expect.",
      },
      {
        heading: "Track cash, not credit",
        body: "Log revenue on the day it lands in your account and expenses on the day you pay them.",
      },
      {
        heading: "Set one monthly target",
        body: "A single revenue target for the month keeps the team honest. Revisit it monthly, never daily.",
      },
      {
        heading: "Review for ten minutes every Friday",
        body: "What came in, what went out, what changed, one action for next week. Ten focused minutes beats an hour of anxiety.",
      },
    ],
    action: "Today: record your last 30 days of revenue and expenses in the dashboard.",
  },
  {
    slug: "first-ten-customers",
    title: "Get your first ten customers without an audience",
    category: "Entrepreneurship",
    minutes: 13,
    summary:
      "Audience is a result, not a prerequisite. Ten customers can come from direct conversations, partnerships and borrowed audiences.",
    steps: [
      {
        heading: "Where your buyers already are",
        body: "Every customer of a similar product already gathers somewhere. Find that place and go there in person.",
      },
      {
        heading: "Partner with adjacent businesses",
        body: "A business that serves the same people but not the same need can promote you to its customers. Offer a referral share.",
      },
      {
        heading: "Borrow an audience",
        body: "Guest posts, community talks, free workshops and useful free tools put you in front of people without a following.",
      },
      {
        heading: "Make the first sale easy",
        body: "Remove friction from buying: clear price, one page, instant access. Most lost sales are not lost on price.",
      },
    ],
    action: "Today: list three places your buyers already gather and two possible partners.",
  },
  {
    slug: "deliver-and-retain",
    title: "Deliver well and keep customers",
    category: "Operations",
    minutes: 8,
    summary:
      "Getting a customer is half the work. Delivery quality and a follow-up habit decide whether they come back.",
    steps: [
      {
        heading: "Set the expectation before the work",
        body: "Say what they get, when they get it and what you need from them. Most complaints come from surprises, not quality.",
      },
      {
        heading: "Finish on time",
        body: "A late delivery of good work is remembered as bad work. If you will miss a date, tell them before the date passes.",
      },
      {
        heading: "Follow up once, then offer the next step",
        body: "After delivery, ask how it went and offer the obvious next purchase. One message is enough.",
      },
      {
        heading: "Ask for a review",
        body: "Ask right after a good outcome, and make it easy. Reviews are how the next customer decides.",
      },
    ],
    action: "Today: write your delivery promise for your main product.",
  },
  {
    slug: "manage-your-time-as-a-founder",
    title: "Run your week like a founder",
    category: "Operations",
    minutes: 9,
    summary:
      "Time is your inventory. A weekly plan beats a busy week, and a hard stop beats an open-ended task.",
    steps: [
      {
        heading: "Choose three outcomes for the week",
        body: "Not a task list — three results. A sale closed, a product shipped, a landing page live.",
      },
      {
        heading: "Batch similar work",
        body: "All writing in one block, all outreach in another. Context switching is where the hours go.",
      },
      {
        heading: "Give each task a time box",
        body: "Ninety minutes, then move on. If it needs more, it needs its own block.",
      },
      {
        heading: "Protect a sales block",
        body: "At least two blocks a week with no internal work at all. Growth stops when nothing reaches a customer.",
      },
    ],
    action: "Today: pick your three outcomes for this week and block the time.",
  },
];

export const LESSON_CATEGORIES = [
  "Entrepreneurship",
  "Sales",
  "Marketing",
  "Finance",
  "Operations",
] as const;

export function getLesson(slug: string): Lesson | undefined {
  return LESSONS.find((lesson) => lesson.slug === slug);
}

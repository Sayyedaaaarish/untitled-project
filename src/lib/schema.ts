import { user } from "./auth-schema";
import {
  bigint,
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

/** A saved artefact: idea, business plan, digital product, landing page, marketing kit. */
export const projects = pgTable(
  "projects",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, {
        onDelete: "cascade",
      }),
    kind: text("kind").notNull(), // idea | plan | product | website | marketing
    title: text("title").notNull(),
    summary: text("summary"),
    content: jsonb("content").notNull().default({}),
    favorite: boolean("favorite").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("projects_user_idx").on(t.userId), index("projects_user_kind_idx").on(t.userId, t.kind)],
);

/** Real ledger entries: money that actually moved. */
export const transactions = pgTable(
  "transactions",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, {
        onDelete: "cascade",
      }),
    type: text("type").notNull(), // revenue | expense
    category: text("category").notNull(),
    amount: bigint("amount", { mode: "number" }).notNull(), // integer paise
    currency: text("currency").notNull().default("INR"),
    note: text("note"),
    occurredOn: timestamp("occurred_on", { withTimezone: true }).notNull().defaultNow(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("transactions_user_idx").on(t.userId), index("transactions_user_date_idx").on(t.userId, t.occurredOn)],
);

/** Forward-looking numbers the user sets deliberately. Never presented as actuals. */
export const projections = pgTable(
  "projections",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, {
        onDelete: "cascade",
      }),
    type: text("type").notNull(), // revenue | expense
    category: text("category").notNull(),
    amount: bigint("amount", { mode: "number" }).notNull(),
    currency: text("currency").notNull().default("INR"),
    month: text("month").notNull(), // YYYY-MM
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("projections_user_idx").on(t.userId)],
);

/** Monthly target the user is working towards. */
export const monthlyTargets = pgTable(
  "monthly_targets",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, {
        onDelete: "cascade",
      }),
    month: text("month").notNull(),
    revenueTarget: bigint("revenue_target", { mode: "number" }).notNull().default(0),
    profitTarget: bigint("profit_target", { mode: "number" }).notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("monthly_targets_user_month_idx").on(t.userId, t.month)],
);

/** AI assistant conversations. */
export const assistantThreads = pgTable(
  "assistant_threads",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, {
        onDelete: "cascade",
      }),
    title: text("title").notNull().default("New conversation"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("assistant_threads_user_idx").on(t.userId)],
);

export const assistantMessages = pgTable(
  "assistant_messages",
  {
    id: text("id").primaryKey(),
    threadId: text("thread_id")
      .notNull()
      .references(() => assistantThreads.id, { onDelete: "cascade" }),
    role: text("role").notNull(), // user | assistant
    content: text("content").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("assistant_messages_thread_idx").on(t.threadId)],
);

/** Learning center progress. */
export const lessonProgress = pgTable(
  "lesson_progress",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, {
        onDelete: "cascade",
      }),
    lessonSlug: text("lesson_slug").notNull(),
    completed: boolean("completed").notNull().default(false),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("lesson_progress_user_lesson_idx").on(t.userId, t.lessonSlug)],
);

/** Purchases and subscriptions (Razorpay is the system of record for money). */
export const purchases = pgTable(
  "purchases",
  {
    id: text("id").primaryKey(),
    userId: text("user_id").references(() => user.id, {
      onDelete: "set null",
    }),
    buyerEmail: text("buyer_email"),
    type: text("type").notNull(), // one_time | subscription
    productId: text("product_id").notNull(),
    productName: text("product_name").notNull(),
    amount: bigint("amount", { mode: "number" }).notNull(),
    currency: text("currency").notNull().default("INR"),
    status: text("status").notNull(),
    provider: text("provider").notNull().default("razorpay"),
    providerRef: text("provider_ref"),
    providerPaymentId: text("provider_payment_id"),
    method: text("method"),
    paidAt: timestamp("paid_at", { withTimezone: true }),
    currentEnd: timestamp("current_end", { withTimezone: true }),
    cancelAtPeriodEnd: boolean("cancel_at_period_end").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("purchases_user_idx").on(t.userId),
    uniqueIndex("purchases_provider_ref_idx").on(t.providerRef),
  ],
);

/** Landing pages published to a public /s/<slug> address. */
export const publishedSites = pgTable(
  "published_sites",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    slug: text("slug").notNull(),
    title: text("title").notNull(),
    content: jsonb("content").notNull().default({}),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("published_sites_slug_idx").on(t.slug),
    index("published_sites_user_idx").on(t.userId),
  ],
);

/** Usage counters for free-plan limits. */
export const usageCounters = pgTable(
  "usage_counters",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, {
        onDelete: "cascade",
      }),
    feature: text("feature").notNull(),
    month: text("month").notNull(), // YYYY-MM
    count: integer("count").notNull().default(0),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [uniqueIndex("usage_counters_user_feature_month_idx").on(t.userId, t.feature, t.month)],
);

/**
 * Beta onboarding answers. One row per user.
 *
 * A row exists as soon as a new account starts onboarding — even if the
 * person skipped the flow — so the welcome flow is only ever shown once.
 * `skippedAt` marks a run that was dismissed, `tourCompletedAt` marks a run
 * that reached the walkthrough.
 */
export const onboardingProfiles = pgTable(
  "onboarding_profiles",
  {
    userId: text("user_id")
      .primaryKey()
      .references(() => user.id, { onDelete: "cascade" }),
    goal: text("goal"), // earn | launch | grow | organise
    stage: text("stage"), // idea | early | revenue | scaling (optional)
    focus: text("focus"), // ideas | products | websites | marketing | money
    monthlyGoal: bigint("monthly_goal", { mode: "number" }).notNull().default(0), // paise
    founderName: text("founder_name"), // what the venture is called
    founderFocus: text("founder_focus"), // what the founder is good at
    completedAt: timestamp("completed_at", { withTimezone: true }).notNull().defaultNow(),
    skippedAt: timestamp("skipped_at", { withTimezone: true }),
    tourCompletedAt: timestamp("tour_completed_at", { withTimezone: true }),
  },
  (t) => [index("onboarding_profiles_completed_idx").on(t.completedAt)],
);

/**
 * Private beta feedback, bug reports and contact messages.
 *
 * Rows are private to the person who sent them and to admins. `email` is only
 * collected for contact messages, where a reply needs it.
 */
export const feedbackReports = pgTable(
  "feedback_reports",
  {
    id: text("id").primaryKey(),
    userId: text("user_id").references(() => user.id, {
      onDelete: "set null",
    }),
    type: text("type").notNull(), // feedback | bug | contact
    title: text("title").notNull(),
    message: text("message").notNull(),
    severity: text("severity"), // low | medium | high (bugs only)
    pageUrl: text("page_url"),
    email: text("email"), // contact messages only
    status: text("status").notNull().default("new"), // new | triaged | closed
    adminNote: text("admin_note"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("feedback_reports_user_idx").on(t.userId),
    index("feedback_reports_type_idx").on(t.type),
    index("feedback_reports_status_idx").on(t.status),
    index("feedback_reports_created_idx").on(t.createdAt),
  ],
);

export type OnboardingProfile = typeof onboardingProfiles.$inferSelect;
export type FeedbackReport = typeof feedbackReports.$inferSelect;
export type Project = typeof projects.$inferSelect;
export type Transaction = typeof transactions.$inferSelect;
export type Projection = typeof projections.$inferSelect;
export type MonthlyTarget = typeof monthlyTargets.$inferSelect;
export type AssistantThread = typeof assistantThreads.$inferSelect;
export type AssistantMessage = typeof assistantMessages.$inferSelect;
export type LessonProgress = typeof lessonProgress.$inferSelect;
export type Purchase = typeof purchases.$inferSelect;
export type PublishedSite = typeof publishedSites.$inferSelect;

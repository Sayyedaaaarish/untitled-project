import type { Metadata } from "next";
import Link from "next/link";
import { and, eq, gte, lt } from "drizzle-orm";
import {
  ArrowRight,
  Brain,
  ChevronDown,
  FileText,
  Globe,
  GraduationCap,
  LayoutDashboard,
  Megaphone,
  Package,
  Sparkles,
  Wallet,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { HeroParticles } from "@/components/hero-particles";
import { HeroVisual } from "@/components/hero-visual";
import { Reveal } from "@/components/reveal";
import { Magnetic } from "@/components/motion/magnetic";
import { ToolCard } from "@/components/motion/tool-card";
import { ScrollProgress } from "@/components/cinematic/scroll-progress";
import { Parallax } from "@/components/cinematic/parallax";
import { KineticWordmark } from "@/components/cinematic/kinetic-wordmark";
import { LightTrail } from "@/components/cinematic/light-trail";
import { HeroAtmosphere } from "@/components/cinematic/hero-atmosphere";
import { CommandCenter } from "@/components/cinematic/command-center";
import {
  WealthPreview,
  type WealthPreviewData,
} from "@/components/cinematic/wealth-preview";
import { db } from "@/lib/db";
import { monthlyTargets, projections, transactions } from "@/lib/schema";
import { getSessionUser } from "@/lib/session";

const TOOLS = [
  {
    icon: Sparkles,
    title: "AI Idea Generator",
    href: "/ideas",
    body: "Describe your skills, budget and hours. Get a business idea with target customers, pricing, competition and the first three steps to launch.",
  },
  {
    icon: FileText,
    title: "AI Business Builder",
    href: "/builder",
    body: "Turn an idea into a business plan, brand name, logo concept, pricing tiers and a week-by-week launch roadmap.",
  },
  {
    icon: Package,
    title: "Digital Product Studio",
    href: "/products",
    body: "Design ebooks, templates, planners and guides with an outline, sample chapter, cover copy and a launch checklist.",
  },
  {
    icon: Globe,
    title: "Website Builder",
    href: "/websites",
    body: "Generate a conversion-ready landing page with hero copy, sections, FAQs and meta description for your offer.",
  },
  {
    icon: Megaphone,
    title: "Marketing Studio",
    href: "/marketing",
    body: "Get a channel strategy, social captions, ad copy, a video script and an email sequence for your first campaign.",
  },
  {
    icon: Wallet,
    title: "Wealth Dashboard",
    href: "/dashboard",
    body: "Track real revenue and expenses, set monthly targets, and see projections kept clearly separate from actuals.",
  },
  {
    icon: GraduationCap,
    title: "Learning Center",
    href: "/learning",
    body: "Practical, step-by-step lessons on entrepreneurship, sales, marketing, finance and running a small team.",
  },
  {
    icon: Brain,
    title: "AI Business Assistant",
    href: "/assistant",
    body: "Ask about pricing, positioning, launch plans or a stuck decision and get a concrete answer you can act on.",
  },
];

const STEPS = [
  {
    step: "01",
    title: "Discover",
    body: "Answer a few questions about your skills, time and budget. The generator returns ideas you can actually build with what you have.",
  },
  {
    step: "02",
    title: "Build",
    body: "Turn the best idea into a plan, a brand, a pricing strategy and a landing page, all generated in minutes, not weeks.",
  },
  {
    step: "03",
    title: "Launch",
    body: "Create the product, publish the marketing kit, open the storefront, and track real money as it comes in.",
  },
];

const FLOATING_CHIPS = ["Idea", "Plan", "Brand", "Product", "Storefront", "Campaign", "Revenue"];

/**
 * Hero headline words, each with its own reveal delay.
 *
 * The wording names what the platform actually does rather than promising an
 * outcome: it develops the idea, plans the business and works towards the
 * first sale.
 */
const HEADLINE = ["Develop", "your", "idea.", "Plan", "the", "business."];

/**
 * Reads the signed-in user's own ledger.
 *
 * Only real saved records are used: no figure on the page is ever invented.
 */
async function loadLiveFigures(userId: string): Promise<WealthPreviewData | null> {
  try {
    const now = new Date();
    const year = now.getUTCFullYear();
    const monthIndex = now.getUTCMonth();
    const monthKey = `${year}-${String(monthIndex + 1).padStart(2, "0")}`;
    const monthStart = new Date(Date.UTC(year, monthIndex, 1));
    const monthEnd = new Date(Date.UTC(year, monthIndex + 1, 1));
    const seriesStart = new Date(Date.UTC(year, monthIndex - 5, 1));

    const rows = await db
      .select({
        type: transactions.type,
        amount: transactions.amount,
        occurredOn: transactions.occurredOn,
      })
      .from(transactions)
      .where(
        and(
          eq(transactions.userId, userId),
          gte(transactions.occurredOn, seriesStart),
        ),
      );

    const projectionRows = await db
      .select({ type: projections.type, amount: projections.amount })
      .from(projections)
      .where(and(eq(projections.userId, userId), eq(projections.month, monthKey)));

    const targetRows = await db
      .select()
      .from(monthlyTargets)
      .where(
        and(
          eq(monthlyTargets.userId, userId),
          eq(monthlyTargets.month, monthKey),
        ),
      );

    const sum = (list: { type: string; amount: number }[], type: string) =>
      list.filter((row) => row.type === type).reduce((total, row) => total + row.amount, 0);

    const monthRows = rows.filter(
      (row) => row.occurredOn >= monthStart && row.occurredOn < monthEnd,
    );
    const revenue = sum(monthRows, "revenue");
    const expenses = sum(monthRows, "expense");

    const series = Array.from({ length: 6 }, (_, index) => {
      const date = new Date(Date.UTC(year, monthIndex - (5 - index), 1));
      const key = `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
      const monthEntries = rows.filter((row) => {
        const rowKey = `${row.occurredOn.getUTCFullYear()}-${String(row.occurredOn.getUTCMonth() + 1).padStart(2, "0")}`;
        return rowKey === key;
      });
      return {
        label: date.toLocaleDateString("en-IN", { month: "short", timeZone: "UTC" }),
        revenue: sum(monthEntries, "revenue"),
        expenses: sum(monthEntries, "expense"),
      };
    });

    return {
      month: monthKey,
      revenue,
      expenses,
      profit: revenue - expenses,
      projection: sum(projectionRows, "revenue"),
      revenueTarget: targetRows[0]?.revenueTarget ?? 0,
      entries: monthRows.length,
      series,
    };
  } catch {
    // A database hiccup must never take the landing page down.
    return null;
  }
}

export const metadata: Metadata = {
  title: "WEALTHOS | Develop your idea, plan the business",
  description:
    "WEALTHOS helps you develop a business idea, write the plan, design the product, publish a landing page, plan the launch and record the money as it arrives.",
  alternates: { canonical: "/" },
};

export default async function HomePage() {
  const user = await getSessionUser();
  const figures = user ? await loadLiveFigures(user.id) : null;

  return (
    <div className="page-enter relative min-h-screen overflow-x-clip">
      <ScrollProgress />
      <SiteHeader />

      {/* ----------------------------------------------------------------
          Hero
          ---------------------------------------------------------------- */}
      <section className="relative isolate overflow-hidden bg-[#FAFCFF]">
        <HeroAtmosphere />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[46rem] opacity-70"
        >
          <HeroParticles />
        </div>
        <Parallax speed={0.06} className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[42rem]">
          <LightTrail className="h-full w-full" />
        </Parallax>
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-40 bg-gradient-to-t from-[#F1F5FA] to-transparent"
        />

        <div aria-hidden className="cine-aurora -z-20" />

        <div className="relative mx-auto max-w-7xl px-4 pb-24 pt-16 sm:px-6 sm:pt-24">
          <div className="text-center">
            <Badge className="mb-7 border-ice/40 bg-white/70 text-ice-800 shadow-[0_10px_30px_-18px_rgb(61_147_232/0.6)] backdrop-blur">
              <Sparkles className="mr-1.5 h-3.5 w-3.5" aria-hidden />
              AI business operating system
            </Badge>

            <KineticWordmark className="glow-heading text-gradient-ice block text-[2rem] font-extrabold tracking-[0.18em] sm:text-5xl" />

            <h1 className="glow-heading font-display mx-auto mt-6 max-w-4xl text-balance text-[2.6rem] font-semibold leading-[1.05] tracking-[-0.02em] text-foreground sm:text-6xl lg:text-[4.4rem]">
              {HEADLINE.map((word, index) => (
                <span
                  key={`${word}-${index}`}
                  className="wealthos-word"
                  style={{ animationDelay: `${420 + index * 90}ms` }}
                >
                  <span
                    className={
                      index === 2 || index === 5 ? "text-gradient-ice mr-[0.25em]" : "mr-[0.25em]"
                    }
                  >
                    {word}
                  </span>
                </span>
              ))}
            </h1>

            <p
              className="mx-auto mt-7 max-w-xl text-pretty text-base leading-relaxed text-muted-foreground sm:text-lg"
              style={{ animation: "wealthos-rise 0.8s cubic-bezier(0.22, 1, 0.36, 1) 1s both" }}
            >
              Eight connected studios: generate a business idea, write the plan, design the
              product, publish a landing page, plan the launch, and record the money as it
              arrives. The dashboard only ever shows figures you entered yourself.
            </p>

            <div
              className="mx-auto mt-10 flex w-full flex-col items-stretch gap-3 sm:flex-row sm:items-center sm:justify-center"
              style={{ animation: "wealthos-rise 0.8s cubic-bezier(0.22, 1, 0.36, 1) 1.15s both" }}
            >
              <Magnetic className="w-full sm:w-auto">
                <Button
                  asChild
                  size="lg"
                  className="pressable-lift wealthos-sheen relative h-12 w-full overflow-hidden rounded-xl border border-white/70 bg-gradient-to-r from-[#80BFFF] to-[#A9DCFF] px-7 text-base font-semibold text-[#0B2B4A] shadow-[0_20px_45px_-22px_rgb(61_147_232/0.75)] transition-transform duration-300 hover:scale-[1.02] has-[>svg]:px-7 sm:w-auto"
                >
                  <Link href={user ? "/command-center" : "/auth/sign-up"}>
                    {user ? "Open command center" : "Create free account"}
                    <ArrowRight className="icon-nudge h-4 w-4" aria-hidden />
                  </Link>
                </Button>
              </Magnetic>
              <Magnetic className="w-full sm:w-auto">
                <Button
                  asChild
                  size="lg"
                  variant="outline"
                  className="pressable-lift h-12 w-full rounded-xl border-border bg-white px-7 text-base font-medium text-foreground shadow-[0_18px_40px_-30px_rgb(16_24_40/0.5)] backdrop-blur transition-all duration-300 hover:border-ice/50 hover:bg-ice-50 hover:text-ice-900 has-[>svg]:px-7 sm:w-auto"
                >
                  <Link href="#tools">
                    See what each tool does
                    <ArrowRight className="icon-nudge ml-2 h-4 w-4" aria-hidden />
                  </Link>
                </Button>
              </Magnetic>
            </div>

            <p
              className="mt-5 text-xs text-muted-foreground"
              style={{ animation: "wealthos-rise 0.8s cubic-bezier(0.22, 1, 0.36, 1) 1.3s both" }}
            >
              Free plan with limited AI runs. Pro is priced and coming soon.
            </p>
          </div>

          <div
            className="mx-auto mt-20 max-w-4xl"
            style={{ animation: "wealthos-rise 1s cubic-bezier(0.22, 1, 0.36, 1) 1.2s both" }}
          >
            <Parallax speed={-0.04}>
              <div className="wealthos-float">
                <HeroVisual />
              </div>
            </Parallax>
          </div>

          <div className="mt-16 flex justify-center">
            <a href="#system" className="cine-scroll-cue text-[11px] uppercase tracking-[0.28em]">
              <span>Scroll</span>
              <ChevronDown className="h-4 w-4" aria-hidden />
            </a>
          </div>
        </div>
      </section>

      {/* ----------------------------------------------------------------
          Parallax: one continuous system
          ---------------------------------------------------------------- */}
      <section id="system" className="relative overflow-hidden border-y border-border bg-[#F1F5FA]/70">
        <Parallax speed={-0.08} className="pointer-events-none absolute inset-0 -z-10">
          <div className="absolute inset-0 bg-[radial-gradient(48rem_26rem_at_50%_40%,rgb(128_191_255/0.14),transparent_70%)]" />
          <div className="absolute inset-0 opacity-[0.35] [background-image:linear-gradient(to_right,rgba(255,255,255,0.045)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.045)_1px,transparent_1px)] [background-size:72px_72px] [mask-image:radial-gradient(60rem_30rem_at_50%_40%,black,transparent)]" />
        </Parallax>

        <Parallax speed={0.12} className="pointer-events-none absolute inset-0 -z-10">
          <div className="absolute left-[6%] top-[18%] hidden lg:block">
            <span className="rounded-full border border-ice/25 bg-ice/10 px-4 py-1.5 text-xs text-ice-800 backdrop-blur">
              Idea
            </span>
          </div>
          <div className="absolute right-[10%] top-[32%] hidden lg:block">
            <span className="rounded-full border border-border bg-ice-100 px-4 py-1.5 text-xs text-muted-foreground backdrop-blur">
              Business plan
            </span>
          </div>
          <div className="absolute left-[14%] bottom-[14%] hidden lg:block">
            <span className="rounded-full border border-border bg-ice-100 px-4 py-1.5 text-xs text-muted-foreground backdrop-blur">
              Product
            </span>
          </div>
          <div className="absolute right-[6%] bottom-[20%] hidden lg:block">
            <span className="rounded-full border border-ice/25 bg-ice/10 px-4 py-1.5 text-xs text-ice-800 backdrop-blur">
              First sale
            </span>
          </div>
        </Parallax>

        <div className="relative mx-auto max-w-6xl px-4 py-24 sm:px-6">
          <Reveal>
            <div className="max-w-2xl">
              <Badge variant="outline" className="border-ice/30 text-ice-800">
                One continuous system
              </Badge>
              <h2 className="glow-heading font-display mt-5 text-3xl font-semibold tracking-tight sm:text-4xl">
                Nothing gets lost between the idea and the first sale.
              </h2>
              <p className="mt-4 text-muted-foreground">
                Each studio hands its output to the next one, so the thread from a first
                thought to a working business stays intact the whole way.
              </p>
            </div>
          </Reveal>

          <div className="mt-12 grid gap-3 sm:grid-cols-3">
            {STEPS.map((step, index) => (
              <Reveal key={step.step} delay={index * 90} className="h-full">
                <div className="surface card-glow group h-full p-5 transition-all duration-300 hover:-translate-y-1 hover:border-ice/30 hover:shadow-[0_24px_60px_-40px_rgba(0,0,0,0.95)]">
                  <span className="font-mono text-xs text-ice-700/80">{step.step}</span>
                  <h3 className="mt-2 text-base font-medium">{step.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{step.body}</p>
                </div>
              </Reveal>
            ))}
          </div>

          <div className="mt-10 flex flex-wrap items-center gap-2">
            {FLOATING_CHIPS.map((chip, index) => (
              <Reveal key={chip} delay={index * 60}>
                <span className="rounded-full border border-border/70 bg-white px-3.5 py-1.5 text-xs text-muted-foreground">
                  {chip}
                </span>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ----------------------------------------------------------------
          Toolkit
          ---------------------------------------------------------------- */}
      <section id="tools" className="relative overflow-hidden">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 h-72 bg-[radial-gradient(40rem_16rem_at_50%_-4rem,rgb(128_191_255/0.14),transparent_70%)]"
        />
        <div className="relative mx-auto max-w-6xl px-4 py-24 sm:px-6">
          <Reveal>
            <div className="max-w-2xl">
              <Badge variant="outline" className="border-ice/30 text-ice-800">
                The toolkit
              </Badge>
              <h2 className="glow-heading font-display mt-5 text-3xl font-semibold tracking-tight sm:text-4xl">
                Eight tools. One business.
              </h2>
              <p className="mt-4 text-muted-foreground">
                Each studio works on its own and feeds the next, so you never lose the thread
                between an idea and its first sale.
              </p>
            </div>
          </Reveal>

          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {TOOLS.map((tool, index) => {
              const Icon = tool.icon;
              return (
                <Reveal key={tool.title} delay={(index % 4) * 80} className="h-full">
                  <ToolCard as="article" className="flex h-full flex-col p-5">
                    <div className="flex items-start justify-between gap-3">
                      <span className="grid h-9 w-9 place-items-center rounded-lg bg-ice/10 ring-1 ring-ice/25 transition-transform duration-300 group-hover:scale-110">
                        <Icon className="icon-nudge h-4.5 w-4.5 text-ice-700" aria-hidden />
                      </span>
                      <span className="font-mono text-[11px] text-muted-foreground/60">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                    </div>
                    <h3 className="mt-4 text-sm font-medium">{tool.title}</h3>
                    <p className="mt-2 flex-1 text-sm leading-relaxed text-muted-foreground">
                      {tool.body}
                    </p>
                    <Link
                      href={tool.href}
                      className="link-wipe mt-4 inline-flex items-center gap-1.5 text-xs text-ice-700 transition-colors hover:text-ice-800"
                    >
                      Open {tool.title.replace(/^AI /, "")}
                      <ArrowRight className="h-3 w-3" aria-hidden />
                    </Link>
                  </ToolCard>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* ----------------------------------------------------------------
          Dashboard
          ---------------------------------------------------------------- */}
      <section id="dashboard" className="relative overflow-hidden border-y border-border bg-[#F1F5FA]/70">
        <Parallax speed={-0.05} className="pointer-events-none absolute inset-0 -z-10">
          <div className="absolute inset-0 bg-[radial-gradient(44rem_22rem_at_70%_30%,rgb(128_191_255/0.13),transparent_70%)]" />
        </Parallax>

        <div className="relative mx-auto max-w-6xl px-4 py-24 sm:px-6">
          <div className="grid gap-10 lg:grid-cols-[0.85fr_1.15fr] lg:items-center">
            <Reveal>
              <div>
                <Badge variant="outline" className="border-ice/30 text-ice-800">
                  <LayoutDashboard className="mr-1.5 h-3.5 w-3.5" aria-hidden />
                  Wealth dashboard
                </Badge>
                <h2 className="glow-heading font-display mt-5 text-3xl font-semibold tracking-tight sm:text-4xl">
                  Know exactly where your business stands
                </h2>
                <p className="mt-4 text-muted-foreground">
                  Record real revenue and expenses as they happen, set a monthly target, and
                  compare it against what you projected. Actuals and projections are always
                  labelled separately, so the numbers never lie to you.
                </p>
                <ul className="mt-6 space-y-3 text-sm text-muted-foreground">
                  {[
                    "Revenue, expenses and profit per month",
                    "Monthly targets with progress against actuals",
                    "Six-month trend of your real numbers",
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-ice" />
                      {item}
                    </li>
                  ))}
                </ul>
                <Link
                  href="/dashboard"
                  className="link-wipe mt-6 inline-flex items-center gap-1.5 text-sm text-ice-700 transition-colors hover:text-ice-800"
                >
                  Open the dashboard
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                </Link>
              </div>
            </Reveal>

            <Reveal delay={90}>
              <WealthPreview data={figures} signedIn={Boolean(user)} />
            </Reveal>
          </div>
        </div>
      </section>

      {/* ----------------------------------------------------------------
          Command center
          ---------------------------------------------------------------- */}
      <section className="relative overflow-hidden">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(52rem_26rem_at_50%_50%,rgb(128_191_255/0.1),transparent_70%)]"
        />
        <div className="relative mx-auto max-w-6xl px-4 py-24 sm:px-6">
          <Reveal>
            <div className="mx-auto max-w-2xl text-center">
              <Badge variant="outline" className="border-ice/30 text-ice-800">
                Command center
              </Badge>
              <h2 className="glow-heading font-display mt-5 text-3xl font-semibold tracking-tight sm:text-4xl">
                One system, wired end to end
              </h2>
              <p className="mt-4 text-muted-foreground">
                An idea becomes a plan, a plan becomes a product, a product becomes a
                storefront, and every campaign feeds straight back into what you build next.
              </p>
            </div>
          </Reveal>

          <div className="mt-14">
            <CommandCenter />
          </div>

          <div className="mt-10 flex justify-center">
            <Button asChild variant="outline" className="pressable-lift rounded-lg">
              <Link href="/command-center">
                Open your command center
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* ----------------------------------------------------------------
          Finale
          ---------------------------------------------------------------- */}
      <section className="relative overflow-hidden border-t border-border bg-[#F1F5FA]/60">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(46rem_18rem_at_50%_120%,rgb(128_191_255/0.16),transparent_70%)]"
        />
        <Parallax speed={0.05} className="pointer-events-none absolute inset-0 -z-10">
          <LightTrail className="h-full w-full rotate-180 opacity-70" />
        </Parallax>

        <div className="relative mx-auto max-w-6xl px-4 py-28 sm:px-6">
          <Reveal>
            <div className="mx-auto max-w-2xl text-center">
              <h2 className="glow-heading font-display text-3xl font-semibold tracking-tight sm:text-4xl">
                Start with what you already have
              </h2>
              <p className="mt-4 text-muted-foreground">
                Pick an idea that fits the time and money you actually have. Build the plan,
                the product, the landing page and the campaign in the same workspace, then
                record every rupee that moves so the dashboard shows your real numbers and
                nothing else.
              </p>
              <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
                <Magnetic className="w-full sm:w-auto">
                  <Button
                    asChild
                    size="lg"
                    className="pressable-lift wealthos-sheen relative h-12 w-full overflow-hidden rounded-xl border border-white/70 bg-gradient-to-r from-[#80BFFF] to-[#A9DCFF] px-7 text-base font-semibold text-[#0B2B4A] shadow-[0_20px_45px_-22px_rgb(61_147_232/0.7)] transition-transform duration-300 hover:scale-[1.02] sm:w-auto"
                  >
                    <Link href="/auth/sign-up">
                      Create your free account
                      <ArrowRight className="icon-nudge ml-2 h-4 w-4" aria-hidden />
                    </Link>
                  </Button>
                </Magnetic>
                <Magnetic className="w-full sm:w-auto">
                  <Button
                    asChild
                    size="lg"
                    variant="outline"
                    className="pressable-lift h-12 w-full rounded-xl border-border/80 bg-white px-7 text-base backdrop-blur transition-colors hover:border-ice/40 hover:bg-ice/10 sm:w-auto"
                  >
                    <Link href="/pricing">Compare plans</Link>
                  </Button>
                </Magnetic>
              </div>

              <p className="font-display mt-10 text-2xl font-semibold italic tracking-tight text-foreground sm:text-3xl">
                Your idea, your plan, your first sale.
              </p>
            </div>
          </Reveal>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}

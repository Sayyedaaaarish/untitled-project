import Link from "next/link";
import {
  ArrowRight,
  Brain,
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

const FEATURES = [
  {
    icon: Sparkles,
    title: "AI Idea Generator",
    body: "Describe your skills, budget and hours. Get a business idea with target customers, pricing, competition and the first three steps to launch.",
  },
  {
    icon: FileText,
    title: "AI Business Builder",
    body: "Turn an idea into a business plan, brand name, logo concept, pricing tiers and a week-by-week launch roadmap.",
  },
  {
    icon: Package,
    title: "Digital Product Studio",
    body: "Design ebooks, templates, planners and guides with an outline, sample chapter, cover copy and a launch checklist.",
  },
  {
    icon: Globe,
    title: "Website Builder",
    body: "Generate a conversion-ready landing page with hero copy, sections, FAQs and meta description for your offer.",
  },
  {
    icon: Megaphone,
    title: "Marketing Studio",
    body: "Get a channel strategy, social captions, ad copy, a video script and an email sequence for your first campaign.",
  },
  {
    icon: Wallet,
    title: "Wealth Dashboard",
    body: "Track real revenue and expenses, set monthly targets, and see projections kept clearly separate from actuals.",
  },
  {
    icon: GraduationCap,
    title: "Learning Center",
    body: "Practical, step-by-step lessons on entrepreneurship, sales, marketing, finance and running a small team.",
  },
  {
    icon: Brain,
    title: "AI Business Assistant",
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
    body: "Turn the best idea into a plan, a brand, a pricing strategy and a landing page — all generated in minutes, not weeks.",
  },
  {
    step: "03",
    title: "Launch",
    body: "Create the product, publish the marketing kit, open the storefront, and track real money as it comes in.",
  },
];

/** Headline words, each with its own reveal delay. */
const HEADLINE = ["Your", "Ideas.", "Your", "Empire.", "Your", "Future."];

export default function HomePage() {
  return (
    <div className="relative min-h-screen overflow-x-clip">
      <SiteHeader />

      <section className="relative isolate overflow-hidden">
        {/* cinematic background layers */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 -z-20 bg-[radial-gradient(70rem_38rem_at_50%_-14rem,oklch(0.72_0.17_163/0.18),transparent_62%)]"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 -z-20 h-[42rem] opacity-70 wealthos-drift bg-[radial-gradient(34rem_22rem_at_18%_12%,oklch(0.72_0.17_163/0.16),transparent_65%)]"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 -z-20 h-[42rem] opacity-60 wealthos-drift bg-[radial-gradient(30rem_20rem_at_84%_6%,oklch(0.86_0.01_260/0.14),transparent_65%)]"
          style={{ animationDelay: "-6s" }}
        />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 -z-10 opacity-80"
        >
          <HeroParticles />
        </div>
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-40 bg-gradient-to-t from-background to-transparent"
        />

        <div className="relative mx-auto max-w-7xl px-4 pb-24 pt-16 sm:px-6 sm:pt-24">
          <div className="grid items-center gap-14 lg:grid-cols-[1.05fr_0.95fr] lg:gap-10">
            <div className="text-center lg:text-left">
              <Badge className="mb-6 border-emerald/30 bg-emerald/10 text-emerald-200 backdrop-blur">
                <Sparkles className="mr-1.5 h-3.5 w-3.5" aria-hidden />
                AI business operating system
              </Badge>

              <h1 className="glow-heading text-balance text-[2.6rem] font-semibold leading-[1.03] tracking-[-0.03em] sm:text-6xl lg:text-[4.2rem]">
                {HEADLINE.map((word, index) => (
                  <span
                    key={`${word}-${index}`}
                    className="wealthos-word"
                    style={{ animationDelay: `${120 + index * 90}ms` }}
                  >
                    <span
                      className={
                        index === 1 || index === 3 ? "text-gradient-emerald mr-[0.25em]" : "mr-[0.25em]"
                      }
                    >
                      {word}
                    </span>
                  </span>
                ))}
              </h1>

              <p
                className="mx-auto mt-7 max-w-xl text-pretty text-base leading-relaxed text-muted-foreground sm:text-lg lg:mx-0"
                style={{ animation: "wealthos-rise 0.8s cubic-bezier(0.22, 1, 0.36, 1) 0.7s both" }}
              >
                Everything you need to turn ambitious ideas into real businesses.
              </p>

              <div
                className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row lg:justify-start"
                style={{ animation: "wealthos-rise 0.8s cubic-bezier(0.22, 1, 0.36, 1) 0.85s both" }}
              >
                <Button
                  asChild
                  size="lg"
                  className="wealthos-sheen relative h-12 w-full overflow-hidden rounded-xl px-7 text-base shadow-[0_18px_50px_-20px_oklch(0.72_0.17_163/0.75)] transition-transform duration-300 hover:scale-[1.02] sm:w-auto"
                >
                  <Link href="/auth/sign-up">
                    Explore WEALTHOS
                    <ArrowRight className="ml-2 h-4 w-4" aria-hidden />
                  </Link>
                </Button>
                <Button
                  asChild
                  size="lg"
                  variant="outline"
                  className="h-12 w-full rounded-xl border-border/80 bg-white/[0.03] px-7 text-base backdrop-blur transition-all duration-300 hover:border-emerald/40 hover:bg-emerald/10 hover:text-emerald-100 sm:w-auto"
                >
                  <Link href="#tools">Discover the Tools</Link>
                </Button>
              </div>

              <p
                className="mt-5 text-xs text-muted-foreground"
                style={{ animation: "wealthos-rise 0.8s cubic-bezier(0.22, 1, 0.36, 1) 1s both" }}
              >
                Free plan with limited AI runs. Pro is priced and coming soon.
              </p>
            </div>

            <div
              className="wealthos-float"
              style={{ animation: "wealthos-rise 1s cubic-bezier(0.22, 1, 0.36, 1) 0.6s both" }}
            >
              <HeroVisual />
            </div>
          </div>

          <div className="mx-auto mt-20 grid max-w-4xl gap-3 sm:grid-cols-3">
            {STEPS.map((s, index) => (
              <Reveal key={s.step} delay={index * 90} className="h-full">
                <div className="surface h-full p-5">
                  <span className="font-mono text-xs text-emerald-300/80">{s.step}</span>
                  <h2 className="mt-2 text-base font-medium">{s.title}</h2>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{s.body}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section id="tools" className="relative border-y border-border/60 bg-card/30">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 h-64 bg-[radial-gradient(40rem_16rem_at_50%_-4rem,oklch(0.72_0.17_163/0.12),transparent_70%)]"
        />
        <div className="relative mx-auto max-w-6xl px-4 py-24 sm:px-6">
          <Reveal>
            <div className="max-w-2xl">
              <h2 className="glow-heading text-3xl font-semibold tracking-tight sm:text-4xl">
                Eight tools. One business.
              </h2>
              <p className="mt-4 text-muted-foreground">
                Each studio works on its own and feeds the next, so you never lose the thread
                between an idea and its first sale.
              </p>
              <Link
                href="/ideas"
                className="mt-4 inline-flex items-center gap-1.5 text-sm text-emerald-300 underline-offset-4 transition-colors hover:text-emerald-200 hover:underline"
              >
                See the idea generator
                <ArrowRight className="h-3.5 w-3.5" aria-hidden />
              </Link>
            </div>
          </Reveal>

          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map((feature, index) => {
              const Icon = feature.icon;
              return (
                <Reveal key={feature.title} delay={(index % 4) * 80} className="h-full">
                  <div className="surface h-full p-5 transition-all duration-300 hover:-translate-y-1 hover:border-emerald/30 hover:shadow-[0_24px_60px_-40px_rgba(0,0,0,0.95)]">
                    <span className="grid h-9 w-9 place-items-center rounded-lg bg-emerald/10 ring-1 ring-emerald/25">
                      <Icon className="h-4.5 w-4.5 text-emerald-300" aria-hidden />
                    </span>
                    <h3 className="mt-4 text-sm font-medium">{feature.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                      {feature.body}
                    </p>
                  </div>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      <section className="relative mx-auto max-w-6xl px-4 py-24 sm:px-6">
        <Reveal>
          <div className="surface relative overflow-hidden p-8 sm:p-12">
            <div
              aria-hidden
              className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[radial-gradient(circle,oklch(0.72_0.17_163/0.16),transparent_70%)]"
            />
            <div className="relative grid gap-10 lg:grid-cols-2 lg:items-center">
              <div>
                <Badge variant="outline" className="border-emerald/30 text-emerald-200">
                  <LayoutDashboard className="mr-1.5 h-3.5 w-3.5" aria-hidden />
                  Wealth dashboard
                </Badge>
                <h2 className="glow-heading mt-4 text-3xl font-semibold tracking-tight">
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
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                {[
                  { label: "Revenue (actual)", value: "₹0" },
                  { label: "Expenses (actual)", value: "₹0" },
                  { label: "Profit (actual)", value: "₹0" },
                  { label: "Revenue (projection)", value: "₹0" },
                ].map((card) => (
                  <div
                    key={card.label}
                    className="rounded-xl border border-border bg-background/60 p-4"
                  >
                    <p className="text-xs text-muted-foreground">{card.label}</p>
                    <p className="mt-1.5 text-2xl font-semibold tabular-nums">{card.value}</p>
                  </div>
                ))}
                <p className="text-xs text-muted-foreground sm:col-span-2">
                  Every dashboard starts at zero. Actual figures appear only after you record
                  them, and projections stay separate from actuals.
                </p>
              </div>
            </div>
          </div>
        </Reveal>
      </section>

      <section className="relative border-t border-border/60 bg-card/30">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(46rem_18rem_at_50%_120%,oklch(0.72_0.17_163/0.14),transparent_70%)]"
        />
        <div className="relative mx-auto max-w-6xl px-4 py-24 sm:px-6">
          <Reveal>
            <div className="mx-auto max-w-2xl text-center">
              <h2 className="glow-heading text-3xl font-semibold tracking-tight sm:text-4xl">
                Start with what you already have
              </h2>
              <p className="mt-4 text-muted-foreground">
                Everything you need to discover opportunities, build businesses, and create
                lasting wealth — all in one platform. No capital needed. No team. Pick an idea
                that fits your week, build it with the studios, and track the money as it
                lands.
              </p>
              <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
                <Button
                  asChild
                  size="lg"
                  className="wealthos-sheen relative h-12 w-full overflow-hidden rounded-xl px-7 text-base shadow-[0_18px_50px_-20px_oklch(0.72_0.17_163/0.7)] transition-transform duration-300 hover:scale-[1.02] sm:w-auto"
                >
                  <Link href="/auth/sign-up">
                    Create your free account
                    <ArrowRight className="ml-2 h-4 w-4" aria-hidden />
                  </Link>
                </Button>
                <Button
                  asChild
                  size="lg"
                  variant="outline"
                  className="h-12 w-full rounded-xl px-7 text-base transition-colors hover:border-emerald/40 hover:bg-emerald/10 sm:w-auto"
                >
                  <Link href="/pricing">Compare plans</Link>
                </Button>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}

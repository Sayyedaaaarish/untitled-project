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

export default function HomePage() {
  return (
    <div className="min-h-screen">
      <SiteHeader />

      <section className="relative overflow-hidden">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 h-[38rem] bg-[radial-gradient(60rem_30rem_at_50%_-8rem,oklch(0.72_0.17_163/0.16),transparent_65%)]"
        />
        <div className="relative mx-auto max-w-6xl px-4 pb-20 pt-16 sm:px-6 sm:pt-24">
          <div className="mx-auto max-w-3xl text-center">
            <Badge className="mb-6 border-emerald/30 bg-emerald/10 text-emerald-200">
              <Sparkles className="mr-1.5 h-3.5 w-3.5" aria-hidden />
              AI business operating system
            </Badge>
            <h1 className="text-balance text-4xl font-semibold leading-[1.08] tracking-tight sm:text-6xl">
              <span className="text-gradient-emerald">Your Ideas. Your Empire.</span>
              <br />
              Your Future.
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-pretty text-base leading-relaxed text-muted-foreground sm:text-lg">
              Everything you need to discover opportunities, build businesses, and create
              lasting wealth — all in one platform.
            </p>
            <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Button asChild size="lg" className="h-11 w-full rounded-xl px-6 sm:w-auto">
                <Link href="/auth/sign-up">
                  Start building free
                  <ArrowRight className="ml-2 h-4 w-4" aria-hidden />
                </Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="h-11 w-full rounded-xl px-6 sm:w-auto"
              >
                <Link href="/ideas">See the idea generator</Link>
              </Button>
            </div>
            <p className="mt-4 text-xs text-muted-foreground">
              Free plan with limited AI runs. Upgrade to Pro when you need more.
            </p>
          </div>

          <div className="mx-auto mt-16 grid max-w-4xl gap-3 sm:grid-cols-3">
            {STEPS.map((s) => (
              <div
                key={s.step}
                className="surface animate-rise p-5"
                style={{ animationDelay: `${Number(s.step) * 80}ms` }}
              >
                <span className="font-mono text-xs text-emerald-300/80">{s.step}</span>
                <h2 className="mt-2 text-base font-medium">{s.title}</h2>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{s.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="border-y border-border/60 bg-card/30">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
          <div className="max-w-2xl">
            <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
              Eight tools. One business.
            </h2>
            <p className="mt-4 text-muted-foreground">
              Each studio works on its own and feeds the next, so you never lose the thread
              between an idea and its first sale.
            </p>
          </div>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map((feature) => {
              const Icon = feature.icon;
              return (
                <div key={feature.title} className="surface p-5 transition-colors hover:border-emerald/30">
                  <Icon className="h-5 w-5 text-emerald-300" aria-hidden />
                  <h3 className="mt-4 text-sm font-medium">{feature.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    {feature.body}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
        <div className="surface overflow-hidden p-8 sm:p-12">
          <div className="grid gap-10 lg:grid-cols-2 lg:items-center">
            <div>
              <Badge variant="outline" className="border-emerald/30 text-emerald-200">
                <LayoutDashboard className="mr-1.5 h-3.5 w-3.5" aria-hidden />
                Wealth dashboard
              </Badge>
              <h2 className="mt-4 text-3xl font-semibold tracking-tight">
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
                <div key={card.label} className="rounded-xl border border-border bg-background/60 p-4">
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
      </section>

      <section className="border-t border-border/60 bg-card/30">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
              Start with what you already have
            </h2>
            <p className="mt-4 text-muted-foreground">
              No capital needed. No team. Pick an idea that fits your week, build it with the
              studios, and track the money as it lands.
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Button asChild size="lg" className="h-11 w-full rounded-xl px-6 sm:w-auto">
                <Link href="/auth/sign-up">
                  Create your free account
                  <ArrowRight className="ml-2 h-4 w-4" aria-hidden />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="h-11 w-full rounded-xl px-6 sm:w-auto">
                <Link href="/pricing">Compare plans</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-border/60">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-10 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <span className="text-xs font-semibold tracking-[0.2em]">WEALTHOS</span>
          <nav className="flex flex-wrap gap-4" aria-label="Footer">
            <Link href="/pricing" className="transition-colors hover:text-foreground">
              Pricing
            </Link>
            <Link href="/learning" className="transition-colors hover:text-foreground">
              Learning center
            </Link>
            <Link href="/auth/sign-in" className="transition-colors hover:text-foreground">
              Sign in
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}

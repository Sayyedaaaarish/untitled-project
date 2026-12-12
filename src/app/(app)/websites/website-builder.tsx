"use client";

import { useState } from "react";
import Link from "next/link";
import { Globe, ExternalLink } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { ActionState } from "@/components/action-state";
import { SaveButton } from "@/components/save-project";
import { postJson } from "@/lib/client-api";
import { useSession } from "@/lib/auth-client";
import type { LandingPage } from "@/lib/ai-prompts";

export function WebsiteBuilder() {
  const { data: session } = useSession();
  const [business, setBusiness] = useState("");
  const [page, setPage] = useState<LandingPage | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [slug, setSlug] = useState("");
  const [publishing, setPublishing] = useState(false);
  const [publishError, setPublishError] = useState<string | null>(null);
  const [publishedUrl, setPublishedUrl] = useState<string | null>(null);

  async function generate(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setPending(true);
    const { data, error: apiError } = await postJson<{ page: LandingPage }>(
      "/api/ai/websites",
      { business },
    );
    setPending(false);
    if (apiError) {
      setError(apiError);
      return;
    }
    setPage(data?.page ?? null);
    setPublishedUrl(null);
    setPublishError(null);
  }

  async function publish() {
    if (!page) return;
    setPublishing(true);
    setPublishError(null);
    const { data, error: apiError } = await postJson<{ url: string }>(
      "/api/websites/publish",
      { slug, title: page.pageTitle, content: { page } },
    );
    setPublishing(false);
    if (apiError) {
      setPublishError(apiError);
      return;
    }
    setPublishedUrl(data?.url ?? null);
  }

  return (
    <div className="space-y-8">
      <Card className="surface">
        <CardHeader>
          <CardTitle className="text-base">Describe the offer</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={generate} className="space-y-4" noValidate>
            <div className="space-y-2">
              <Label htmlFor="business">Your business</Label>
              <Textarea
                id="business"
                rows={4}
                placeholder="A 6-week online course that teaches first-time parents to cook 10 quick meals under ₹150 a meal."
                value={business}
                onChange={(e) => setBusiness(e.target.value)}
                required
              />
            </div>
            <ActionState
              pending={pending}
              error={error}
              success={null}
              submitLabel="Generate landing page"
              busyLabel="Writing your page…"
            >
              <div />
            </ActionState>
          </form>
        </CardContent>
      </Card>

      {page ? (
        <Card className="surface">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Globe className="h-4 w-4 text-emerald-300" aria-hidden />
              {page.pageTitle}
            </CardTitle>
            <p className="text-sm text-muted-foreground">{page.metaDescription}</p>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="rounded-xl border border-emerald/25 bg-emerald/5 p-5">
              <p className="text-lg font-semibold text-emerald-100">{page.hero.headline}</p>
              <p className="mt-1.5 text-sm text-muted-foreground">{page.hero.subheadline}</p>
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <span className="rounded-lg bg-emerald px-4 py-2 text-sm font-medium text-emerald-950">
                  {page.hero.cta}
                </span>
                <span className="text-xs text-muted-foreground">{page.hero.socialProofNote}</span>
              </div>
            </div>

            <div className="space-y-3">
              {page.sections.map((section) => (
                <div key={section.heading} className="rounded-lg border border-border bg-background/50 p-4">
                  <p className="text-sm font-medium">{section.heading}</p>
                  <p className="mt-1.5 text-sm text-muted-foreground">{section.body}</p>
                  {section.bullets?.length ? (
                    <ul className="mt-2 space-y-1 text-sm text-muted-foreground">
                      {section.bullets.map((b) => (
                        <li key={b}>• {b}</li>
                      ))}
                    </ul>
                  ) : null}
                </div>
              ))}
            </div>

            <Separator />

            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                FAQs
              </p>
              <dl className="mt-2 space-y-2">
                {page.faq.map((item) => (
                  <div key={item.question} className="rounded-lg border border-border bg-background/50 p-3">
                    <dt className="text-sm font-medium">{item.question}</dt>
                    <dd className="mt-1 text-sm text-muted-foreground">{item.answer}</dd>
                  </div>
                ))}
              </dl>
            </div>

            <p className="text-xs text-muted-foreground">
              Design direction: {page.colorMood}. Footer: {page.footer}
            </p>

            <SaveButton
              kind="website"
              title={page.pageTitle}
              summary={page.hero.subheadline}
              content={{ page }}
            />

            <Separator />

            <div className="space-y-3">
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Publish
              </p>
              <div className="flex flex-col gap-2 sm:flex-row">
                <Input
                  value={slug}
                  onChange={(e) =>
                    setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-"))
                  }
                  placeholder="my-business-slug"
                  aria-label="Public URL slug"
                />
                <Button
                  variant="outline"
                  className="rounded-lg"
                  onClick={publish}
                  disabled={publishing || !session?.user || slug.length < 3}
                >
                  {publishing ? "Publishing…" : session?.user ? "Publish page" : "Sign in to publish"}
                </Button>
              </div>
              {publishError ? (
                <p role="alert" className="text-xs text-destructive">
                  {publishError}
                </p>
              ) : null}
              {publishedUrl ? (
                <p className="flex items-center gap-2 text-xs text-emerald-200">
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden />
                  Live at{" "}
                  <Link href={publishedUrl} className="underline underline-offset-4">
                    {publishedUrl}
                  </Link>
                </p>
              ) : null}
            </div>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}

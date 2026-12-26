"use client";

import { useState } from "react";
import Link from "next/link";
import { Globe, ExternalLink, RefreshCw, Rocket } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { ToolWorkspace } from "@/components/workspace/tool-workspace";
import { ProgressPanel } from "@/components/workspace/progress-panel";
import { ResultBlock, ResultPanel } from "@/components/workspace/result-panel";
import { InputConsole } from "@/components/workspace/input-console";
import { CopyButton } from "@/components/workspace/copy-button";
import { SaveButton } from "@/components/save-project";
import { notifyError, notifySuccess } from "@/components/motion/notify";
import { postJson } from "@/lib/client-api";
import { useAiTask } from "@/lib/use-ai-task";
import { useSession } from "@/lib/auth-client";
import { pageToText } from "@/lib/artifact-text";
import type { LandingPage } from "@/lib/ai-prompts";

export function WebsiteBuilder() {
  const { data: session } = useSession();
  const [business, setBusiness] = useState("");
  const [page, setPage] = useState<LandingPage | null>(null);
  const [slug, setSlug] = useState("");
  const [publishing, setPublishing] = useState(false);
  const [publishError, setPublishError] = useState<string | null>(null);
  const [publishedUrl, setPublishedUrl] = useState<string | null>(null);
  const task = useAiTask<{ page: LandingPage }>();

  async function generate() {
    const data = await task.run("/api/ai/websites", { business });
    if (data?.page) {
      setPage(data.page);
      setPublishedUrl(null);
      setPublishError(null);
    }
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    await generate();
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
      notifyError("Could not publish the page", apiError);
      return;
    }
    setPublishedUrl(data?.url ?? null);
    notifySuccess("Page published", data?.url ?? undefined);
  }

  return (
    <ToolWorkspace
      tool="websites"
      title="Website Builder"
      description="Describe the offer and get a landing page: headline, sections, FAQs and design direction, then publish it to a live URL you can share."
      status={
        task.status === "running"
          ? "running"
          : task.status === "error"
            ? "error"
            : page
              ? "done"
              : "idle"
      }
      elapsed={task.elapsed}
    >
      <InputConsole
        title="Describe the offer"
        description="The more concrete the offer, the sharper the page."
        collapsed={Boolean(page)}
        summary={business || "No brief yet"}
      >
        <form onSubmit={onSubmit} className="space-y-4" noValidate>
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
          <Button
            type="submit"
            className="pressable-lift w-full rounded-lg"
            disabled={task.running}
          >
            {task.running ? "Writing your page…" : "Generate landing page"}
          </Button>
        </form>
      </InputConsole>

      {task.running ? (
        <ProgressPanel
          stages={task.stages}
          running
          elapsed={task.elapsed}
          error={task.error}
              onCancel={task.cancel}
            />
      ) : null}

      {task.error && !task.running ? (
        <Card className="surface border-destructive/40">
          <CardContent className="pt-6">
            <p role="alert" className="text-sm text-destructive">
              {task.error}
            </p>
            <Button
              variant="outline"
              className="mt-4 rounded-lg"
              onClick={() => generate()}
              disabled={task.running}
            >
              <RefreshCw className="mr-2 h-4 w-4" aria-hidden />
              Try again
            </Button>
          </CardContent>
        </Card>
      ) : null}

      {page ? (
        <ResultPanel
          eyebrow="Landing page"
          title={page.pageTitle}
          subtitle={page.metaDescription}
          actions={
            <CopyButton value={pageToText(page)} label="Copy page" variant="outline" />
          }
        >
          <div className="space-y-6">
            <div className="rounded-xl border border-ice/25 bg-ice/5 p-5">
              <p className="text-lg font-semibold text-ice-900">{page.hero.headline}</p>
              <p className="mt-1.5 text-sm text-muted-foreground">{page.hero.subheadline}</p>
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <span className="rounded-lg bg-ice px-4 py-2 text-sm font-medium text-ice-950">
                  {page.hero.cta}
                </span>
                <span className="text-xs text-muted-foreground">{page.hero.socialProofNote}</span>
              </div>
            </div>

            <ResultBlock title="Page sections">
              <div className="space-y-3">
                {page.sections.map((section) => (
                  <div
                    key={section.heading}
                    className="rounded-lg border border-border bg-background/50 p-4"
                  >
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
            </ResultBlock>

            <Separator />

            <ResultBlock title="FAQs">
              <dl className="space-y-2">
                {page.faq.map((item) => (
                  <div
                    key={item.question}
                    className="rounded-lg border border-border bg-background/50 p-3"
                  >
                    <dt className="text-sm font-medium">{item.question}</dt>
                    <dd className="mt-1 text-sm text-muted-foreground">{item.answer}</dd>
                  </div>
                ))}
              </dl>
            </ResultBlock>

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

            <ResultBlock title="Publish" icon={<Rocket className="h-3.5 w-3.5 text-ice-700" aria-hidden />}>
              <div className="space-y-3">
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
                    className="pressable-lift rounded-lg"
                    onClick={publish}
                    disabled={publishing || !session?.user || slug.length < 3}
                  >
                    {publishing
                      ? "Publishing…"
                      : session?.user
                        ? "Publish page"
                        : "Sign in to publish"}
                  </Button>
                </div>
                {!session?.user ? (
                  <p className="text-xs text-muted-foreground">
                    Publishing needs a signed-in account so the page belongs to you.
                  </p>
                ) : null}
                {publishError ? (
                  <p role="alert" className="text-xs text-destructive">
                    {publishError}
                  </p>
                ) : null}
                {publishedUrl ? (
                  <p className="flex items-center gap-2 text-xs text-ice-800">
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden />
                    Live at{" "}
                    <Link href={publishedUrl} className="link-wipe underline underline-offset-4">
                      {publishedUrl}
                    </Link>
                  </p>
                ) : null}
              </div>
            </ResultBlock>
          </div>
        </ResultPanel>
      ) : null}
    </ToolWorkspace>
  );
}

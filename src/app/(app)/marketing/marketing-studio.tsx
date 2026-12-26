"use client";

import { useState } from "react";
import { Megaphone, Video, Mail, Target, RefreshCw } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { ToolWorkspace } from "@/components/workspace/tool-workspace";
import { ProgressPanel } from "@/components/workspace/progress-panel";
import { ResultBlock, ResultPanel } from "@/components/workspace/result-panel";
import { InputConsole } from "@/components/workspace/input-console";
import { CopyButton } from "@/components/workspace/copy-button";
import { SaveButton } from "@/components/save-project";
import { useAiTask } from "@/lib/use-ai-task";
import { kitToText } from "@/lib/artifact-text";
import type { MarketingKit } from "@/lib/ai-prompts";

export function MarketingStudio() {
  const [business, setBusiness] = useState("");
  const [focus, setFocus] = useState("");
  const [kit, setKit] = useState<MarketingKit | null>(null);
  const task = useAiTask<{ kit: MarketingKit }>();

  async function generate() {
    const data = await task.run("/api/ai/marketing", { business, focus });
    if (data?.kit) setKit(data.kit);
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    await generate();
  }

  return (
    <ToolWorkspace
      tool="marketing"
      title="Marketing Studio"
      description="Pick the channels that fit your business, then get the posts, ad copy, a video script and a three-email sequence written for them."
      status={
        task.status === "running"
          ? "running"
          : task.status === "error"
            ? "error"
            : kit
              ? "done"
              : "idle"
      }
      elapsed={task.elapsed}
    >
      <InputConsole
        title="What are you promoting?"
        description="Add a focus to steer the campaign, the default is launch awareness and first sales."
        collapsed={Boolean(kit)}
        summary={[business, focus].filter(Boolean).join(" · ") || "No brief yet"}
      >
        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          <div className="space-y-2">
            <Label htmlFor="business">Your business</Label>
            <Textarea
              id="business"
              rows={3}
              placeholder="A print-on-demand store selling study planners for Indian engineering students."
              value={business}
              onChange={(e) => setBusiness(e.target.value)}
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="focus">Campaign focus (optional)</Label>
            <Input
              id="focus"
              placeholder="Launch awareness and first 10 sales"
              value={focus}
              onChange={(e) => setFocus(e.target.value)}
            />
          </div>
          <Button
            type="submit"
            className="pressable-lift w-full rounded-lg"
            disabled={task.running}
          >
            {task.running ? "Writing your campaign…" : "Build the marketing kit"}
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

      {kit ? (
        <ResultPanel
          eyebrow="Marketing kit"
          title={kit.channels[0]?.channel ? `Campaign for ${kit.channels[0].channel}` : "Your campaign"}
          subtitle={kit.strategy.slice(0, 140)}
          actions={
            <CopyButton value={kitToText(kit)} label="Copy kit" variant="outline" />
          }
        >
          <div className="space-y-6">
            <ResultBlock title="Strategy" icon={<Target className="h-3.5 w-3.5 text-ice-700" aria-hidden />}>
              <p className="text-sm leading-relaxed text-muted-foreground">{kit.strategy}</p>
              <div className="mt-3 grid gap-3 sm:grid-cols-3">
                {kit.channels.map((channel) => (
                  <div
                    key={channel.channel}
                    className="rounded-lg border border-border bg-background/50 p-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-medium">{channel.channel}</p>
                      <Badge variant="outline">{channel.cadence}</Badge>
                    </div>
                    <p className="mt-1.5 text-sm text-muted-foreground">{channel.why}</p>
                  </div>
                ))}
              </div>
            </ResultBlock>

            <div className="rounded-xl border border-border bg-background/40 p-4">
              <Tabs defaultValue="posts">
                <TabsList>
                  <TabsTrigger value="posts">
                    <Megaphone className="mr-1.5 h-3.5 w-3.5" aria-hidden /> Posts
                  </TabsTrigger>
                  <TabsTrigger value="ads">Ads</TabsTrigger>
                  <TabsTrigger value="video">
                    <Video className="mr-1.5 h-3.5 w-3.5" aria-hidden /> Video script
                  </TabsTrigger>
                  <TabsTrigger value="email">
                    <Mail className="mr-1.5 h-3.5 w-3.5" aria-hidden /> Email
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="posts" className="space-y-3 pt-4">
                  {kit.posts.map((post, i) => (
                    <div
                      key={`${post.channel}-${i}`}
                      className="rounded-lg border border-border bg-background/50 p-4"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-medium uppercase tracking-wide text-ice-800">
                          {post.channel}
                        </p>
                        <p className="text-xs text-muted-foreground">CTA: {post.cta}</p>
                      </div>
                      <p className="mt-2 whitespace-pre-wrap text-sm text-muted-foreground">
                        {post.caption}
                      </p>
                      <p className="mt-2 text-xs text-muted-foreground/80">
                        {post.hashtags.join(" ")}
                      </p>
                    </div>
                  ))}
                </TabsContent>

                <TabsContent value="ads" className="space-y-3 pt-4">
                  {kit.adCopy.map((ad) => (
                    <div
                      key={ad.platform}
                      className="rounded-lg border border-border bg-background/50 p-4"
                    >
                      <p className="text-xs font-medium uppercase tracking-wide text-ice-800">
                        {ad.platform}
                      </p>
                      <p className="mt-2 text-sm font-medium">{ad.headline}</p>
                      <p className="mt-1 text-sm text-muted-foreground">{ad.body}</p>
                      <p className="mt-2 text-xs text-muted-foreground">CTA: {ad.cta}</p>
                    </div>
                  ))}
                </TabsContent>

                <TabsContent value="video" className="pt-4">
                  <p className="text-sm text-muted-foreground">
                    Runtime: {kit.videoScript.duration}
                  </p>
                  <ol className="mt-3 space-y-2">
                    {kit.videoScript.beats.map((beat) => (
                      <li
                        key={beat.time}
                        className="rounded-lg border border-border bg-background/50 p-4"
                      >
                        <p className="font-mono text-xs text-ice-700/80">{beat.time}</p>
                        <p className="mt-1 text-sm font-medium">{beat.scene}</p>
                        <p className="mt-1 text-sm text-muted-foreground">{beat.voiceover}</p>
                      </li>
                    ))}
                  </ol>
                </TabsContent>

                <TabsContent value="email" className="space-y-3 pt-4">
                  {kit.emailSequence.map((email) => (
                    <div
                      key={email.subject}
                      className="rounded-lg border border-border bg-background/50 p-4"
                    >
                      <p className="text-sm font-medium">{email.subject}</p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        Preview: {email.preview}
                      </p>
                      <p className="mt-2 whitespace-pre-wrap text-sm text-muted-foreground">
                        {email.body}
                      </p>
                    </div>
                  ))}
                </TabsContent>
              </Tabs>
            </div>

            <SaveButton
              kind="marketing"
              title={`Marketing kit, ${kit.channels[0]?.channel ?? "campaign"}`}
              summary={kit.strategy.slice(0, 160)}
              content={{ kit }}
            />
          </div>
        </ResultPanel>
      ) : null}
    </ToolWorkspace>
  );
}

"use client";

import { useState } from "react";
import { Megaphone, Video, Mail, Target } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ActionState } from "@/components/action-state";
import { SaveButton } from "@/components/save-project";
import { postJson } from "@/lib/client-api";
import type { MarketingKit } from "@/lib/ai-prompts";

export function MarketingStudio() {
  const [business, setBusiness] = useState("");
  const [focus, setFocus] = useState("");
  const [kit, setKit] = useState<MarketingKit | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function generate(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setPending(true);
    const { data, error: apiError } = await postJson<{ kit: MarketingKit }>(
      "/api/ai/marketing",
      { business, focus },
    );
    setPending(false);
    if (apiError) {
      setError(apiError);
      return;
    }
    setKit(data?.kit ?? null);
  }

  return (
    <div className="space-y-8">
      <Card className="surface">
        <CardHeader>
          <CardTitle className="text-base">What are you promoting?</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={generate} className="space-y-4" noValidate>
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
            <ActionState
              pending={pending}
              error={error}
              success={null}
              submitLabel="Build the marketing kit"
              busyLabel="Writing your campaign…"
            >
              <div />
            </ActionState>
          </form>
        </CardContent>
      </Card>

      {kit ? (
        <div className="space-y-4">
          <Card className="surface">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Target className="h-4 w-4 text-emerald-300" aria-hidden />
                Strategy
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm leading-relaxed text-muted-foreground">{kit.strategy}</p>
              <div className="grid gap-3 sm:grid-cols-3">
                {kit.channels.map((channel) => (
                  <div key={channel.channel} className="rounded-lg border border-border bg-background/50 p-4">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-medium">{channel.channel}</p>
                      <Badge variant="outline">{channel.cadence}</Badge>
                    </div>
                    <p className="mt-1.5 text-sm text-muted-foreground">{channel.why}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card className="surface">
            <CardContent className="pt-6">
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
                    <div key={`${post.channel}-${i}`} className="rounded-lg border border-border bg-background/50 p-4">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-medium uppercase tracking-wide text-emerald-200">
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
                    <div key={ad.platform} className="rounded-lg border border-border bg-background/50 p-4">
                      <p className="text-xs font-medium uppercase tracking-wide text-emerald-200">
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
                      <li key={beat.time} className="rounded-lg border border-border bg-background/50 p-4">
                        <p className="font-mono text-xs text-emerald-300/80">{beat.time}</p>
                        <p className="mt-1 text-sm font-medium">{beat.scene}</p>
                        <p className="mt-1 text-sm text-muted-foreground">{beat.voiceover}</p>
                      </li>
                    ))}
                  </ol>
                </TabsContent>

                <TabsContent value="email" className="space-y-3 pt-4">
                  {kit.emailSequence.map((email) => (
                    <div key={email.subject} className="rounded-lg border border-border bg-background/50 p-4">
                      <p className="text-sm font-medium">{email.subject}</p>
                      <p className="mt-0.5 text-xs text-muted-foreground">Preview: {email.preview}</p>
                      <p className="mt-2 whitespace-pre-wrap text-sm text-muted-foreground">
                        {email.body}
                      </p>
                    </div>
                  ))}
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>

          <SaveButton
            kind="marketing"
            title={`Marketing kit — ${kit.channels[0]?.channel ?? "campaign"}`}
            summary={kit.strategy.slice(0, 160)}
            content={{ kit }}
          />
        </div>
      ) : null}
    </div>
  );
}

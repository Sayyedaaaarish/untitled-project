"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Check, Circle, Clock, GraduationCap } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { LESSONS, LESSON_CATEGORIES, type Lesson } from "@/lib/lessons";
import { getJson, postJson } from "@/lib/client-api";
import { useSession } from "@/lib/auth-client";

export function LearningCenter() {
  const { data: session, isPending: sessionPending } = useSession();
  const [active, setActive] = useState<Lesson | null>(null);
  const [completed, setCompleted] = useState<string[]>([]);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (sessionPending) return;
    if (!session?.user) {
      setLoaded(true);
      return;
    }
    getJson<{ progress: { lessonSlug: string; completed: boolean }[] }>(
      "/api/learning/progress",
    ).then(({ data }) => {
      setCompleted(
        (data?.progress ?? []).filter((p) => p.completed).map((p) => p.lessonSlug),
      );
      setLoaded(true);
    });
  }, [session, sessionPending]);

  async function toggle(lesson: Lesson) {
    if (!session?.user) {
      setError("Sign in to track your progress across lessons.");
      return;
    }
    setPending(true);
    setError(null);
    const next = !completed.includes(lesson.slug);
    const { error: apiError } = await postJson("/api/learning/progress", {
      lessonSlug: lesson.slug,
      completed: next,
    });
    setPending(false);
    if (apiError) {
      setError(apiError);
      return;
    }
    setCompleted((prev) =>
      next ? [...prev, lesson.slug] : prev.filter((slug) => slug !== lesson.slug),
    );
  }

  const progress = Math.round((completed.length / LESSONS.length) * 100);

  return (
    <div className="space-y-6">
      <Card className="surface">
        <CardContent className="pt-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium">Your progress</p>
              <p className="mt-1 text-sm text-muted-foreground">
                {completed.length} of {LESSONS.length} lessons completed
              </p>
            </div>
            <div className="w-full max-w-xs">
              <Progress value={progress} aria-label="Course completion" />
              <p className="mt-1.5 text-right text-xs text-muted-foreground">{progress}%</p>
            </div>
          </div>
          {!session?.user ? (
            <p className="mt-4 text-sm text-muted-foreground">
              Lessons are free to read.{" "}
              <Link href="/auth/sign-in" className="text-foreground underline underline-offset-4">
                Sign in
              </Link>{" "}
              to save your progress.
            </p>
          ) : null}
          {error ? (
            <p role="alert" className="mt-3 text-sm text-destructive">
              {error}
            </p>
          ) : null}
        </CardContent>
      </Card>

      <Tabs defaultValue="all">
        <TabsList className="flex-wrap">
          <TabsTrigger value="all">All</TabsTrigger>
          {LESSON_CATEGORIES.map((category) => (
            <TabsTrigger key={category} value={category}>
              {category}
            </TabsTrigger>
          ))}
        </TabsList>

        {["all", ...LESSON_CATEGORIES].map((category) => {
          const lessons = LESSONS.filter(
            (lesson) => category === "all" || lesson.category === category,
          );
          return (
            <TabsContent key={category} value={category} className="mt-4 space-y-3">
              {lessons.map((lesson) => {
                const done = completed.includes(lesson.slug);
                return (
                  <Card key={lesson.slug} className="surface">
                    <CardHeader>
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0">
                          <CardTitle className="text-base">{lesson.title}</CardTitle>
                          <p className="mt-1 text-sm text-muted-foreground">{lesson.summary}</p>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          <Badge variant="outline">
                            <Clock className="mr-1 h-3 w-3" aria-hidden />
                            {lesson.minutes} min
                          </Badge>
                          <Badge variant="outline">{lesson.category}</Badge>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {active?.slug === lesson.slug ? (
                        <div className="space-y-4">
                          <ol className="space-y-3">
                            {lesson.steps.map((step, i) => (
                              <li
                                key={step.heading}
                                className="rounded-lg border border-border bg-background/50 p-4"
                              >
                                <p className="text-sm font-medium">
                                  <span className="mr-2 font-mono text-xs text-emerald-300/80">
                                    {i + 1}.
                                  </span>
                                  {step.heading}
                                </p>
                                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                                  {step.body}
                                </p>
                              </li>
                            ))}
                          </ol>
                          <div className="rounded-lg border border-emerald/25 bg-emerald/5 p-4">
                            <p className="flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-emerald-200">
                              <GraduationCap className="h-3.5 w-3.5" aria-hidden />
                              Do this now
                            </p>
                            <p className="mt-1.5 text-sm text-muted-foreground">{lesson.action}</p>
                          </div>
                          <div className="flex flex-col gap-2 sm:flex-row">
                            <Button
                              variant="outline"
                              className="rounded-lg sm:w-auto"
                              onClick={() => toggle(lesson)}
                              disabled={pending}
                            >
                              {done ? (
                                <>
                                  <Check className="mr-2 h-4 w-4" aria-hidden /> Completed
                                </>
                              ) : (
                                <>
                                  <Circle className="mr-2 h-4 w-4" aria-hidden /> Mark complete
                                </>
                              )}
                            </Button>
                            <Button
                              variant="ghost"
                              className="rounded-lg sm:w-auto"
                              onClick={() => setActive(null)}
                            >
                              Close
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <Button
                          variant="outline"
                          className="rounded-lg"
                          onClick={() => setActive(lesson)}
                        >
                          {done ? "Review lesson" : "Start lesson"}
                        </Button>
                      )}
                    </CardContent>
                  </Card>
                );
              })}
            </TabsContent>
          );
        })}
      </Tabs>

      {!loaded ? (
        <p className="text-sm text-muted-foreground">Loading your progress…</p>
      ) : null}
    </div>
  );
}

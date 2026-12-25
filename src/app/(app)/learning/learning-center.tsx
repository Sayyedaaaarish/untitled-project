"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Check, Circle, Clock, GraduationCap } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { ToolWorkspace } from "@/components/workspace/tool-workspace";
import { CopyButton } from "@/components/workspace/copy-button";
import { Skeleton } from "@/components/motion/ai-loader";
import { notifyError, notifySuccess } from "@/components/motion/notify";
import { LESSONS, LESSON_CATEGORIES, type Lesson } from "@/lib/lessons";
import { getJson, postJson } from "@/lib/client-api";
import { useSession } from "@/lib/auth-client";

function lessonToText(lesson: Lesson): string {
  return [
    lesson.title,
    lesson.summary,
    "",
    ...lesson.steps.flatMap((step, index) => [
      `${index + 1}. ${step.heading}`,
      step.body,
      "",
    ]),
    "Do this now",
    lesson.action,
  ].join("\n");
}

export function LearningCenter() {
  const { data: session, isPending: sessionPending } = useSession();
  const [active, setActive] = useState<Lesson | null>(null);
  const [completed, setCompleted] = useState<string[]>([]);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const reduceMotion = useReducedMotion();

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
      notifyError("Sign in to track progress");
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
      notifyError("Could not save your progress", apiError);
      return;
    }
    setCompleted((prev) =>
      next ? [...prev, lesson.slug] : prev.filter((slug) => slug !== lesson.slug),
    );
    notifySuccess(next ? "Lesson completed" : "Lesson reopened", lesson.title);
  }

  const progress = Math.round((completed.length / LESSONS.length) * 100);

  return (
    <ToolWorkspace
      tool="learning"
      title="Learning Center"
      description="Short, practical lessons on building a business from scratch. Work through them in any order, your progress is saved to your account."
      status={loaded ? (completed.length ? "done" : "idle") : "running"}
    >
      <Card className="surface">
        <CardContent className="pt-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium">Your progress</p>
              <p className="mt-1 text-sm text-muted-foreground">
                {loaded
                  ? `${completed.length} of ${LESSONS.length} lessons completed`
                  : "Loading your progress…"}
              </p>
            </div>
            <div className="w-full max-w-xs">
              <Progress value={loaded ? progress : 0} aria-label="Course completion" />
              <p className="mt-1.5 text-right text-xs text-muted-foreground">
                {loaded ? `${progress}%` : "Not yet"}
              </p>
            </div>
          </div>
          {!session?.user ? (
            <p className="mt-4 text-sm text-muted-foreground">
              Lessons are free to read.{" "}
              <Link href="/auth/sign-in" className="link-wipe text-foreground underline underline-offset-4">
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

      {!loaded ? (
        <div className="space-y-3" aria-hidden>
          <Skeleton className="h-9 w-56" />
          {[0, 1, 2].map((index) => (
            <Skeleton key={index} className="h-28" rounded="rounded-xl" />
          ))}
        </div>
      ) : (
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
                  const open = active?.slug === lesson.slug;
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
                            {done ? (
                              <Badge className="border-ice/40 bg-ice/15 text-ice-800">
                                <Check className="mr-1 h-3 w-3" aria-hidden />
                                Done
                              </Badge>
                            ) : null}
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <AnimatePresence initial={false}>
                          {open ? (
                            <motion.div
                              key="body"
                              initial={
                                reduceMotion ? false : { height: 0, opacity: 0 }
                              }
                              animate={{ height: "auto", opacity: 1 }}
                              exit={reduceMotion ? undefined : { height: 0, opacity: 0 }}
                              transition={{
                                duration: 0.4,
                                ease: [0.22, 1, 0.36, 1],
                              }}
                              className="overflow-hidden"
                            >
                              <div className="space-y-4">
                                <ol className="space-y-3">
                                  {lesson.steps.map((step, i) => (
                                    <li
                                      key={step.heading}
                                      className="rounded-lg border border-border bg-background/50 p-4"
                                    >
                                      <p className="text-sm font-medium">
                                        <span className="mr-2 font-mono text-xs text-ice-700/80">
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
                                <div className="rounded-lg border border-ice/25 bg-ice/5 p-4">
                                  <p className="flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-ice-800">
                                    <GraduationCap className="h-3.5 w-3.5" aria-hidden />
                                    Do this now
                                  </p>
                                  <p className="mt-1.5 text-sm text-muted-foreground">
                                    {lesson.action}
                                  </p>
                                </div>
                                <div className="flex flex-col gap-2 sm:flex-row">
                                  <Button
                                    variant="outline"
                                    className="pressable-lift rounded-lg sm:w-auto"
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
                                  <CopyButton
                                    value={lessonToText(lesson)}
                                    label="Copy lesson"
                                    variant="outline"
                                    className="sm:w-auto"
                                  />
                                </div>
                              </div>
                            </motion.div>
                          ) : null}
                        </AnimatePresence>

                        {!open ? (
                          <Button
                            variant="outline"
                            className="pressable-lift rounded-lg"
                            onClick={() => setActive(lesson)}
                          >
                            {done ? "Review lesson" : "Start lesson"}
                          </Button>
                        ) : null}
                      </CardContent>
                    </Card>
                  );
                })}
              </TabsContent>
            );
          })}
        </Tabs>
      )}
    </ToolWorkspace>
  );
}

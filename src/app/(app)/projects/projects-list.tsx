"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { FolderOpen, RefreshCw, Star, Trash2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/motion/ai-loader";
import { getJson } from "@/lib/client-api";
import { useSession } from "@/lib/auth-client";

type Project = {
  id: string;
  kind: string;
  title: string;
  summary: string | null;
  favorite: boolean;
  updatedAt: string;
  content?: Record<string, unknown>;
};

const KIND_LABELS: Record<string, string> = {
  idea: "Ideas",
  plan: "Business plans",
  product: "Digital products",
  website: "Landing pages",
  marketing: "Marketing kits",
};

export function ProjectsList() {
  const { data: session, isPending: sessionPending } = useSession();
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [active, setActive] = useState<Project | null>(null);
  const [detail, setDetail] = useState<Project | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);

  async function openProject(project: Project) {
    setActive(project);
    setDetail(null);
    setDetailError(null);
    setDetailLoading(true);
    const { data, error: apiError } = await getJson<{ project: Project }>(
      `/api/projects/${project.id}`,
    );
    setDetailLoading(false);
    if (apiError) {
      setDetailError(apiError);
      return;
    }
    setDetail(data?.project ?? project);
  }

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    const { data, error: apiError } = await getJson<{ projects: Project[] }>("/api/projects");
    setLoading(false);
    setRefreshing(false);
    if (apiError) {
      setError(apiError);
      return;
    }
    setProjects(data?.projects ?? []);
  }, []);

  useEffect(() => {
    if (sessionPending) return;
    if (!session?.user) {
      setLoading(false);
      return;
    }
    load();
  }, [load, session, sessionPending]);

  if (sessionPending) {
    return <ProjectsSkeleton />;
  }

  if (!session?.user) {
    return (
      <Card className="surface">
        <CardContent className="space-y-3 pt-6">
          <p className="text-sm font-medium">Sign in to see your projects</p>
          <p className="text-sm text-muted-foreground">
            Every idea, plan, product and campaign you save is kept here, tied to your
            account.
          </p>
          <Button asChild className="rounded-lg">
            <Link href="/auth/sign-in?redirectTo=/projects">Sign in</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (loading) return <ProjectsSkeleton />;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          {projects.length} saved {projects.length === 1 ? "project" : "projects"}
        </p>
        <Button
          variant="outline"
          size="sm"
          className="rounded-lg"
          onClick={() => load(true)}
          disabled={refreshing}
        >
          <RefreshCw className={`mr-1.5 h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} aria-hidden />
          Refresh
        </Button>
      </div>

      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}

      {!projects.length ? (
        <Card className="surface">
          <CardContent className="space-y-3 pt-6">
            <FolderOpen className="h-5 w-5 text-ice-700" aria-hidden />
            <p className="text-sm font-medium">Nothing saved yet</p>
            <p className="text-sm text-muted-foreground">
              Generate an idea, a plan or a marketing kit and save it to see it here.
            </p>
            <div className="flex flex-wrap gap-2">
              <Button asChild size="sm" className="rounded-lg">
                <Link href="/ideas">Generate an idea</Link>
              </Button>
              <Button asChild size="sm" variant="outline" className="rounded-lg">
                <Link href="/builder">Build a plan</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Tabs defaultValue="all">
          <TabsList className="flex-wrap">
            <TabsTrigger value="all">All</TabsTrigger>
            {Object.entries(KIND_LABELS).map(([kind, label]) => (
              <TabsTrigger key={kind} value={kind}>
                {label}
              </TabsTrigger>
            ))}
          </TabsList>
          {["all", ...Object.keys(KIND_LABELS)].map((kind) => {
            const rows = projects.filter((p) => kind === "all" || p.kind === kind);
            return (
              <TabsContent key={kind} value={kind} className="mt-4 space-y-3">
                {rows.length === 0 ? (
                  <p className="rounded-lg border border-dashed border-border px-4 py-8 text-center text-sm text-muted-foreground">
                    Nothing here yet.
                  </p>
                ) : (
                  rows.map((project) => (
                    <Card key={project.id} className="surface">
                      <CardContent className="flex flex-wrap items-center justify-between gap-3 pt-6">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="truncate text-sm font-medium">{project.title}</p>
                            <Badge variant="outline">
                              {KIND_LABELS[project.kind] ?? project.kind}
                            </Badge>
                            {project.favorite ? (
                              <Star className="h-3.5 w-3.5 fill-ice text-ice-700" aria-hidden />
                            ) : null}
                          </div>
                          {project.summary ? (
                            <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
                              {project.summary}
                            </p>
                          ) : null}
                          <p className="mt-1 text-xs text-muted-foreground">
                            Saved{" "}
                            {new Date(project.updatedAt).toLocaleDateString("en-IN", {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                            })}
                          </p>
                        </div>
                        <Button
                          variant="outline"
                          size="sm"
                          className="rounded-lg"
                            onClick={() => openProject(project)}
                        >
                          View
                        </Button>
                      </CardContent>
                    </Card>
                  ))
                )}
              </TabsContent>
            );
          })}
        </Tabs>
      )}

      {active ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[rgb(16_24_40/0.45)] p-4">
          <Card className="surface max-h-[80vh] w-full max-w-2xl overflow-y-auto">
            <CardContent className="space-y-4 pt-6">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-lg font-semibold">{active.title}</p>
                  <p className="mt-1 text-sm text-muted-foreground">{active.summary}</p>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setActive(null)}
                  className="rounded-lg"
                >
                  Close
                </Button>
              </div>
              {detailError ? (
                <p role="alert" className="text-sm text-destructive">
                  {detailError}
                </p>
              ) : null}
              {detailLoading ? (
                <div className="skeleton h-40 w-full rounded-lg" aria-hidden />
              ) : detail?.content ? (
                <pre className="scrollbar-thin max-h-[50vh] overflow-auto rounded-lg border border-border bg-background/60 p-4 text-xs leading-relaxed text-muted-foreground">
                  {JSON.stringify(detail.content, null, 2)}
                </pre>
              ) : (
                <p className="text-sm text-muted-foreground">This project has no saved content.</p>
              )}
              <Button
                variant="outline"
                className="rounded-lg"
                onClick={async () => {
                  await fetch(`/api/projects/${active.id}`, { method: "DELETE" });
                  setActive(null);
                  load(true);
                }}
              >
                <Trash2 className="mr-2 h-4 w-4" aria-hidden />
                Delete project
              </Button>
            </CardContent>
          </Card>
        </div>
      ) : null}
    </div>
  );
}

/** Placeholder cards that match the shape of the project grid. */
function ProjectsSkeleton() {
  return (
    <div className="space-y-4" role="status" aria-label="Loading your projects">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, index) => (
          <div key={index} className="space-y-3 rounded-xl border border-border bg-card/70 p-4">
            <Skeleton className="h-4 w-2/3" rounded="rounded-full" />
            <Skeleton className="h-3 w-full" rounded="rounded-full" />
            <Skeleton className="h-3 w-4/5" rounded="rounded-full" />
            <Skeleton className="h-6 w-24" rounded="rounded-full" />
          </div>
        ))}
      </div>
    </div>
  );
}

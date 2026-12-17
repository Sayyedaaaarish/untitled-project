"use client";

import { useState } from "react";
import { Check, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { postJson } from "@/lib/client-api";
import { useSession } from "@/lib/auth-client";
import { notifySuccess } from "@/components/motion/notify";

type Kind = "idea" | "plan" | "product" | "website" | "marketing";

/** Saves a generated artefact to My Projects and reports the outcome. */
export function useSaveProject() {
  const { data: session } = useSession();
  const [state, setState] = useState<{ kind: "idle" | "saved" | "error"; message: string }>({
    kind: "idle",
    message: "",
  });

  async function save(kind: Kind, title: string, summary: string, content: unknown) {
    if (!session?.user) {
      setState({ kind: "error", message: "Sign in to save this to your projects." });
      return false;
    }
    const { error } = await postJson("/api/projects", { kind, title, summary, content });
    if (error) {
      setState({ kind: "error", message: error });
      return false;
    }
    setState({ kind: "saved", message: `Saved “${title}” to My Projects.` });
    notifySuccess("Saved to My Projects", title);
    return true;
  }

  return { save, state, setState };
}

export function SaveButton({
  kind,
  title,
  summary,
  content,
  label = "Save to my projects",
}: {
  kind: Kind;
  title: string;
  summary: string;
  content: unknown;
  label?: string;
}) {
  const { save, state } = useSaveProject();
  const busy = state.kind === "saved";

  return (
    <div className="space-y-2">
      <Button
        variant="outline"
        className="w-full rounded-lg"
        onClick={() => save(kind, title, summary, content)}
      >
        {busy ? (
          <span className="success-mark grid h-4 w-4 place-items-center rounded-full bg-ice/20">
            <Check className="h-2.5 w-2.5 text-ice-800" aria-hidden />
          </span>
        ) : (
          <Save className="h-4 w-4" aria-hidden />
        )}
        {busy ? "Saved" : label}
      </Button>
      {state.kind !== "idle" ? (
        <p
          role="status"
          className={`text-xs ${
            state.kind === "error" ? "text-destructive" : "text-ice-800"
          }`}
        >
          {state.message}
        </p>
      ) : null}
    </div>
  );
}

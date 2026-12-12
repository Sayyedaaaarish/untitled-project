export const IDEA_HANDOFF_KEY = "wealthos.ideaHandoff";

export type IdeaHandoff = {
  idea: string;
  context: string;
  savedProjectId?: string;
};

export function readIdeaHandoff(): IdeaHandoff | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(IDEA_HANDOFF_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as IdeaHandoff;
  } catch {
    return null;
  }
}

export function writeIdeaHandoff(handoff: IdeaHandoff): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(IDEA_HANDOFF_KEY, JSON.stringify(handoff));
  } catch {
    return;
  }
}

export function clearIdeaHandoff(): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(IDEA_HANDOFF_KEY);
  } catch {
    return;
  }
}

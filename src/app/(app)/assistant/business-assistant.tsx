"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Brain, Send, User } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { getJson, postJson } from "@/lib/client-api";
import { useSession } from "@/lib/auth-client";

type Message = { role: "user" | "assistant"; content: string };

const STARTERS = [
  "How should I price a consulting service for my first five clients?",
  "I have no audience. What is the fastest way to get my first sale?",
  "Help me write a one-page offer for my skill.",
  "What should I track in my first month of revenue?",
];

export function BusinessAssistant() {
  const { data: session } = useSession();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [threadId, setThreadId] = useState<string | undefined>(undefined);
  const [threads, setThreads] = useState<{ id: string; title: string }[]>([]);
  const bottomRef = useRef<HTMLDivElement>(null);

  const loadThreads = useCallback(async () => {
    const { data } = await getJson<{ threads: { id: string; title: string }[] }>(
      "/api/assistant/threads",
    );
    setThreads(data?.threads ?? []);
  }, []);

  useEffect(() => {
    if (!session?.user) return;
    loadThreads();
  }, [session, loadThreads]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function send(text: string) {
    const question = text.trim();
    if (!question || pending) return;
    setError(null);
    setPending(true);
    const history = [...messages];
    setMessages([...history, { role: "user", content: question }]);
    const { data, error: apiError } = await postJson<{ answer: string; threadId?: string }>(
      "/api/ai/assistant",
      { message: question, threadId, history },
    );
    setPending(false);
    if (apiError) {
      setError(apiError);
      setMessages(history);
      return;
    }
    if (data?.threadId) setThreadId(data.threadId);
    if (session?.user) loadThreads();
    setMessages([...history, { role: "user", content: question }, { role: "assistant", content: data?.answer ?? "" }]);
  }

  return (
    <div className="space-y-4">
      {threads.length ? (
        <div className="flex flex-wrap gap-2">
          {threads.map((thread) => (
            <button
              key={thread.id}
              type="button"
              onClick={async () => {
                setThreadId(thread.id);
                const { data } = await getJson<{
                  messages: { role: string; content: string }[];
                }>(`/api/assistant/messages?threadId=${thread.id}`);
                const loaded = (data?.messages ?? []).map((m) => ({
                  role: m.role as "user" | "assistant",
                  content: m.content,
                }));
                setMessages(loaded);
              }}
              className={`rounded-lg border px-3 py-1.5 text-xs transition-colors ${
                threadId === thread.id
                  ? "border-emerald/40 text-emerald-200"
                  : "border-border text-muted-foreground hover:text-foreground"
              }`}
            >
              {thread.title}
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              setThreadId(undefined);
              setMessages([]);
            }}
            className="rounded-lg border border-border px-3 py-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground"
          >
            New conversation
          </button>
        </div>
      ) : null}
      <Card className="surface">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Brain className="h-4 w-4 text-emerald-300" aria-hidden />
            Ask about your business
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {messages.length === 0 ? (
            <div className="space-y-2">
              <p className="text-sm text-muted-foreground">
                {session
                  ? "Ask a question about pricing, launch, marketing or money."
                  : "Ask a question about pricing, launch, marketing or money. Sign in to keep the conversation."}
              </p>
              <div className="grid gap-2 sm:grid-cols-2">
                {STARTERS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => send(s)}
                    className="rounded-lg border border-border bg-background/50 px-3 py-2.5 text-left text-sm text-muted-foreground transition-colors hover:border-emerald/30 hover:text-foreground"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {messages.map((message, i) => (
                <div key={i} className="flex gap-3">
                  <Avatar className="h-8 w-8 shrink-0">
                    <AvatarFallback
                      className={
                        message.role === "user"
                          ? "bg-silver/15 text-silver"
                          : "bg-emerald/20 text-emerald-200"
                      }
                    >
                      {message.role === "user" ? (
                        <User className="h-4 w-4" aria-hidden />
                      ) : (
                        <Brain className="h-4 w-4" aria-hidden />
                      )}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs text-muted-foreground">
                      {message.role === "user" ? "You" : "WEALTHOS assistant"}
                    </p>
                    <div className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">
                      {message.content}
                    </div>
                  </div>
                </div>
              ))}
              {pending ? (
                <div className="flex gap-3">
                  <Avatar className="h-8 w-8 shrink-0">
                    <AvatarFallback className="bg-emerald/20 text-emerald-200">
                      <Brain className="h-4 w-4" aria-hidden />
                    </AvatarFallback>
                  </Avatar>
                  <div className="shimmer h-5 w-40 rounded-md" aria-label="Assistant is thinking" />
                </div>
              ) : null}
              <div ref={bottomRef} />
            </div>
          )}

          {error ? (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          ) : null}

          <form
            className="flex items-end gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              send(input);
              setInput("");
            }}
          >
            <Textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about pricing, launch or money…"
              rows={2}
              className="min-h-[44px] resize-none"
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  send(input);
                  setInput("");
                }
              }}
            />
            <Button type="submit" size="icon" className="h-11 w-11 shrink-0" disabled={pending}>
              <Send className="h-4 w-4" aria-hidden />
              <span className="sr-only">Send</span>
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

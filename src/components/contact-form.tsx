"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { postJson } from "@/lib/client-api";
import { notifySuccess } from "@/components/motion/notify";
import { AiLoader } from "@/components/motion/ai-loader";

export function ContactForm() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);
    const { error: submitError } = await postJson("/api/feedback", {
      type: "contact",
      title: subject || `Message from ${name || "a visitor"}`,
      message,
      email,
    });
    setPending(false);
    if (submitError) {
      setError(`${submitError} Your message was not sent — please try again.`);
      return;
    }
    setSent(true);
    notifySuccess("Message sent", "We reply to the address you gave us.");
  }

  if (sent) {
    return (
      <Card className="surface">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-xl">
            <span className="success-mark grid h-6 w-6 place-items-center rounded-full bg-ice/15 ring-1 ring-ice/40">
              <Check className="h-3.5 w-3.5 text-ice-800" aria-hidden />
            </span>
            Message sent
          </CardTitle>
          <CardDescription>
            We read every message during the beta and reply to the address you gave us.
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <Card className="surface">
      <CardHeader>
        <CardTitle className="text-xl">Send us a message</CardTitle>
        <CardDescription>
          Use this for questions about your account, the beta, or anything else.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          <div className="space-y-2">
            <Label htmlFor="contact-name">Your name</Label>
            <Input
              id="contact-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              autoComplete="name"
              placeholder="Your name"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="contact-email">Email</Label>
            <Input
              id="contact-email"
              type="email"
              inputMode="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@example.com"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="contact-subject">Subject</Label>
            <Input
              id="contact-subject"
              value={subject}
              onChange={(event) => setSubject(event.target.value)}
              placeholder="What is this about?"
              maxLength={160}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="contact-message">Message</Label>
            <Textarea
              id="contact-message"
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              placeholder="Tell us what you need."
              className="min-h-[140px] text-base sm:text-sm"
              maxLength={4000}
              required
            />
          </div>

          {error ? (
            <p
              role="alert"
              className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
            >
              {error}
            </p>
          ) : null}

          <Button type="submit" className="w-full rounded-lg" disabled={pending}>
            {pending ? (
              <AiLoader label="Sending…" size="sm" />
            ) : (
              "Send message"
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

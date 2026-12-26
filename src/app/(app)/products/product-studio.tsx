"use client";

import { useState } from "react";
import { Package, BookOpen, RefreshCw, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { ToolWorkspace } from "@/components/workspace/tool-workspace";
import { ProgressPanel } from "@/components/workspace/progress-panel";
import { ResultBlock, ResultPanel } from "@/components/workspace/result-panel";
import { InputConsole } from "@/components/workspace/input-console";
import { CopyButton } from "@/components/workspace/copy-button";
import { SaveButton } from "@/components/save-project";
import { useAiTask } from "@/lib/use-ai-task";
import { productToText } from "@/lib/artifact-text";
import type { DigitalProduct } from "@/lib/ai-prompts";

const TYPES = [
  { value: "ebook", label: "Ebook" },
  { value: "template", label: "Template" },
  { value: "guide", label: "Guide" },
  { value: "planner", label: "Planner" },
  { value: "course", label: "Mini course" },
  { value: "toolkit", label: "Toolkit" },
];

export function ProductStudio() {
  const [topic, setTopic] = useState("");
  const [productType, setProductType] = useState("ebook");
  const [product, setProduct] = useState<DigitalProduct | null>(null);
  const task = useAiTask<{ product: DigitalProduct }>();

  async function generate() {
    const data = await task.run("/api/ai/products", { topic, productType });
    if (data?.product) setProduct(data.product);
  }

  async function create(event: React.FormEvent) {
    event.preventDefault();
    await generate();
  }

  return (
    <ToolWorkspace
      tool="products"
      title="Digital Product Studio"
      description="Describe what you want to sell. The studio writes the cover, the outline, a real sample section, a price in rupees and a launch checklist."
      status={
        task.status === "running"
          ? "running"
          : task.status === "error"
            ? "error"
            : product
              ? "done"
              : "idle"
      }
      elapsed={task.elapsed}
    >
      <InputConsole
        title="What should you sell?"
        description="Pick a format and a topic. Both shape the outline and the price."
        collapsed={Boolean(product)}
        summary={topic ? `${topic} · ${productType}` : "No brief yet"}
      >
        <form onSubmit={create} className="space-y-4" noValidate>
          <div className="grid gap-4 sm:grid-cols-[1fr_220px]">
            <div className="space-y-2">
              <Label htmlFor="topic">Topic</Label>
              <Input
                id="topic"
                placeholder="Budgeting for first-time parents"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="productType">Format</Label>
              <Select value={productType} onValueChange={setProductType}>
                <SelectTrigger id="productType">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TYPES.map((t) => (
                    <SelectItem key={t.value} value={t.value}>
                      {t.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <Button
            type="submit"
            className="pressable-lift w-full rounded-lg"
            disabled={task.running}
          >
            {task.running ? "Designing your product…" : "Design the digital product"}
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

      {product ? (
        <ResultPanel
          eyebrow="Digital product"
          title={product.productTitle}
          subtitle={product.productType}
          actions={
            <CopyButton value={productToText(product)} label="Copy product" variant="outline" />
          }
        >
          <div className="space-y-6">
            <div className="rounded-lg border border-ice/25 bg-ice/5 p-4">
              <p className="text-xs font-medium uppercase tracking-wide text-ice-800">
                {product.coverCopy.headline}
              </p>
              <p className="mt-1.5 text-sm text-muted-foreground">
                {product.coverCopy.subheadline}
              </p>
              <ul className="mt-2 space-y-1 text-sm text-muted-foreground">
                {product.coverCopy.bullets.map((b) => (
                  <li key={b}>• {b}</li>
                ))}
              </ul>
            </div>

            <ResultBlock
              title="Outline"
              icon={<BookOpen className="h-3.5 w-3.5 text-ice-700" aria-hidden />}
            >
              <ol className="space-y-2">
                {product.outline.map((section, i) => (
                  <li
                    key={section.section}
                    className="rounded-lg border border-border bg-background/50 p-3"
                  >
                    <p className="text-sm font-medium">
                      <span className="mr-2 font-mono text-xs text-ice-700/80">
                        {i + 1}.
                      </span>
                      {section.section}
                    </p>
                    <p className="mt-1 text-sm text-muted-foreground">{section.detail}</p>
                  </li>
                ))}
              </ol>
            </ResultBlock>

            <Separator />

            <ResultBlock title="Sample section">
              <p className="whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">
                {product.sampleChapter}
              </p>
            </ResultBlock>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-lg border border-border bg-background/50 p-4">
                <p className="text-xs font-medium">Suggested price</p>
                <p className="mt-1 text-lg font-semibold tabular-nums text-ice-800">
                  {product.priceSuggestion.price}
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {product.priceSuggestion.rationale}
                </p>
              </div>
              <div className="rounded-lg border border-border bg-background/50 p-4">
                <p className="flex items-center gap-2 text-xs font-medium">
                  <Sparkles className="h-3.5 w-3.5 text-ice-700" aria-hidden />
                  Launch checklist
                </p>
                <ul className="mt-2 space-y-1 text-sm text-muted-foreground">
                  {product.launchChecklist.map((c) => (
                    <li key={c}>• {c}</li>
                  ))}
                </ul>
              </div>
            </div>

            <SaveButton
              kind="product"
              title={product.productTitle}
              summary={product.coverCopy.subheadline}
              content={{ product }}
            />
          </div>
        </ResultPanel>
      ) : null}
    </ToolWorkspace>
  );
}

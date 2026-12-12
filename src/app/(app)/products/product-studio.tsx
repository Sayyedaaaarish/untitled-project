"use client";

import { useState } from "react";
import { Package, BookOpen } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { ActionState } from "@/components/action-state";
import { SaveButton } from "@/components/save-project";
import { postJson } from "@/lib/client-api";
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
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function create(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setPending(true);
    const { data, error: apiError } = await postJson<{ product: DigitalProduct }>(
      "/api/ai/products",
      { topic, productType },
    );
    setPending(false);
    if (apiError) {
      setError(apiError);
      return;
    }
    setProduct(data?.product ?? null);
  }

  return (
    <div className="space-y-8">
      <Card className="surface">
        <CardHeader>
          <CardTitle className="text-base">What should you sell?</CardTitle>
        </CardHeader>
        <CardContent>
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
            <ActionState
              pending={pending}
              error={error}
              success={null}
              submitLabel="Design the digital product"
              busyLabel="Designing your product…"
            >
              <div />
            </ActionState>
          </form>
        </CardContent>
      </Card>

      {product ? (
        <Card className="surface">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Package className="h-4 w-4 text-emerald-300" aria-hidden />
              {product.productTitle}
            </CardTitle>
            <p className="text-sm text-muted-foreground">{product.productType}</p>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="rounded-lg border border-emerald/25 bg-emerald/5 p-4">
              <p className="text-xs font-medium uppercase tracking-wide text-emerald-200">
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

            <div>
              <h2 className="flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                <BookOpen className="h-3.5 w-3.5 text-emerald-300" aria-hidden />
                Outline
              </h2>
              <ol className="mt-3 space-y-2">
                {product.outline.map((section, i) => (
                  <li
                    key={section.section}
                    className="rounded-lg border border-border bg-background/50 p-3"
                  >
                    <p className="text-sm font-medium">
                      <span className="mr-2 font-mono text-xs text-emerald-300/80">
                        {i + 1}.
                      </span>
                      {section.section}
                    </p>
                    <p className="mt-1 text-sm text-muted-foreground">{section.detail}</p>
                  </li>
                ))}
              </ol>
            </div>

            <Separator />

            <div>
              <h2 className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Sample section
              </h2>
              <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">
                {product.sampleChapter}
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-lg border border-border bg-background/50 p-4">
                <p className="text-xs font-medium">Suggested price</p>
                <p className="mt-1 text-lg font-semibold tabular-nums text-emerald-200">
                  {product.priceSuggestion.price}
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {product.priceSuggestion.rationale}
                </p>
              </div>
              <div className="rounded-lg border border-border bg-background/50 p-4">
                <p className="text-xs font-medium">Launch checklist</p>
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
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}

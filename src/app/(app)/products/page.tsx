import type { Metadata } from "next";
import { ProductStudio } from "./product-studio";

export const metadata: Metadata = {
  title: "Product Studio — WEALTHOS",
  description: "Design ebooks, templates, guides and planners you can actually build and sell.",
};

export default function ProductsPage() {
  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight">Digital Product Studio</h1>
        <p className="text-sm text-muted-foreground">
          Ebook, template, guide or planner — get the outline, the sample section, the cover
          copy and a launch checklist.
        </p>
      </div>
      <ProductStudio />
    </div>
  );
}

import type { Metadata } from "next";
import { ProductStudio } from "./product-studio";

export const metadata: Metadata = {
  title: "Product Studio | WEALTHOS",
  description: "Design ebooks, templates, guides and planners you can actually build and sell.",
};

export default function ProductsPage() {
  return <ProductStudio />;
}

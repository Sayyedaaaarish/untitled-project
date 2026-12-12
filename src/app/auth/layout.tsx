import Link from "next/link";
import { BrandLogo } from "@/components/brand-logo";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-border/60">
        <div className="mx-auto flex h-16 max-w-6xl items-center px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5" aria-label="WEALTHOS home">
            <BrandLogo variant="mark" className="h-7 w-auto" priority />
            <span className="text-sm font-semibold tracking-[0.2em]">WEALTHOS</span>
          </Link>
        </div>
      </header>
      <main className="flex flex-1 items-center justify-center px-4 py-12">
        <div className="w-full max-w-md">
          <div className="mb-8 flex justify-center">
            <BrandLogo variant="lockup" className="h-14 w-auto sm:h-16" priority />
          </div>
          {children}
        </div>
      </main>
    </div>
  );
}

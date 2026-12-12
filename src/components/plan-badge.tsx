import { Badge } from "@/components/ui/badge";

export function getPlanLabel(isPro: boolean): string {
  return isPro ? "Pro" : "Free";
}

export function PlanBadge({ isPro }: { isPro: boolean }) {
  return (
    <Badge
      variant={isPro ? "default" : "outline"}
      className={isPro ? "bg-emerald/15 text-emerald-200 ring-1 ring-emerald/30" : ""}
    >
      {isPro ? "Pro" : "Free"}
    </Badge>
  );
}

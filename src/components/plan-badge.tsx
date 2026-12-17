import { Badge } from "@/components/ui/badge";

export function getPlanLabel(isPro: boolean): string {
  return isPro ? "Pro" : "Free";
}

export function PlanBadge({ isPro }: { isPro: boolean }) {
  return (
    <Badge
      variant={isPro ? "default" : "outline"}
      className={isPro ? "bg-ice/15 text-ice-800 ring-1 ring-ice/30" : ""}
    >
      {isPro ? "Pro" : "Free"}
    </Badge>
  );
}

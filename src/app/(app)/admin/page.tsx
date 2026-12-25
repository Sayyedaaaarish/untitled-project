import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { and, desc, eq, count } from "drizzle-orm";
import { db } from "@/lib/db";
import { feedbackReports } from "@/lib/schema";
import { getAdminUser } from "@/lib/admin";
import { AdminReportActions } from "@/components/admin-report-actions";
import { AdminEmailCheck } from "@/components/admin-email-check";
import {
  emailFromAddress,
  emailProviderConfigured,
  emailProviderLabel,
  liveOrigin,
  senderDomainStatus,
} from "@/lib/email";
import { Badge } from "@/components/ui/badge";

export const metadata: Metadata = {
  title: "Beta Review | WEALTHOS",
  description: "Review beta feedback, bug reports and contact messages.",
};

const TYPES = ["all", "feedback", "bug", "contact"] as const;
const STATUSES = ["all", "new", "triaged", "closed"] as const;

/** A non-admin gets a missing page, so the area stays invisible. */
export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string; status?: string }>;
}) {
  const admin = await getAdminUser();
  if (!admin) notFound();

  const senderDomain = await senderDomainStatus();

  const params = await searchParams;
  const type = TYPES.includes(params.type as (typeof TYPES)[number])
    ? (params.type as (typeof TYPES)[number])
    : "all";
  const status = STATUSES.includes(params.status as (typeof STATUSES)[number])
    ? (params.status as (typeof STATUSES)[number])
    : "all";

  const conditions = [];
  if (type !== "all") conditions.push(eq(feedbackReports.type, type));
  if (status !== "all") conditions.push(eq(feedbackReports.status, status));

  const rows = await db
    .select()
    .from(feedbackReports)
    .where(and(...conditions))
    .orderBy(desc(feedbackReports.createdAt))
    .limit(100);

  const totals = await db
    .select({
      type: feedbackReports.type,
      status: feedbackReports.status,
      total: count(),
    })
    .from(feedbackReports)
    .groupBy(feedbackReports.type, feedbackReports.status);

  const countFor = (wantType: string, wantStatus?: string) =>
    totals
      .filter((row) => row.type === wantType && (!wantStatus || row.status === wantStatus))
      .reduce((sum, row) => sum + row.total, 0);

  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight">Beta review</h1>
        <p className="text-sm text-muted-foreground">
          Feedback and bug reports from the private beta. User emails are hidden unless the
          message was sent through the contact form and needs a reply.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <SummaryTile label="Feedback" value={countFor("feedback")} />
        <SummaryTile label="Bugs" value={countFor("bug")} />
        <SummaryTile label="Contact messages" value={countFor("contact")} />
      </div>

      <section className="rounded-xl border border-border bg-card/50 p-4">
        <h2 className="text-sm font-medium">Email delivery</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Password reset links are sent with {emailProviderLabel()}
          {emailProviderConfigured() ? (
            <> from {emailFromAddress()}.</>
          ) : (
            <>, but no provider is configured, so reset emails cannot be delivered yet.</>
          )}{" "}
          {liveOrigin() ? (
            <>Links point to {liveOrigin()}.</>
          ) : (
            <>Set BETTER_AUTH_URL so reset links use your live domain.</>
          )}
        </p>
        {emailProviderConfigured() ? (
          <p className="mt-2 flex items-start gap-2 text-sm text-muted-foreground">
            <Badge
              variant="outline"
              className={
                senderDomain.verified === false
                  ? "border-destructive/40 text-destructive"
                  : "border-ice/30 text-ice-800"
              }
            >
              {senderDomain.verified === false
                ? "Sender not verified"
                : senderDomain.verified === true
                  ? "Sender verified"
                  : "Sender unknown"}
            </Badge>
            <span>{senderDomain.detail}</span>
          </p>
        ) : null}
        {emailProviderConfigured() ? (
          <div className="mt-4">
            <AdminEmailCheck defaultTo={admin.email} />
          </div>
        ) : null}
      </section>

      <nav className="flex flex-wrap gap-2" aria-label="Filter reports">
        {TYPES.map((option) => (
          <FilterLink
            key={option}
            href={`/admin?type=${option}&status=${status}`}
            label={option === "all" ? "All types" : option === "bug" ? "Bugs" : option === "feedback" ? "Feedback" : "Contact"}
            active={type === option}
          />
        ))}
        {STATUSES.filter((option) => option !== "all").map((option) => (
          <FilterLink
            key={option}
            href={`/admin?type=${type}&status=${option}`}
            label={option}
            active={status === option}
          />
        ))}
      </nav>

      {rows.length === 0 ? (
        <div className="rounded-xl border border-border bg-card/50 px-4 py-10 text-center text-sm text-muted-foreground">
          Nothing matches this filter yet. New reports appear here as soon as beta users send them.
        </div>
      ) : (
        <ul className="space-y-4">
          {rows.map((report) => (
            <li key={report.id} className="rounded-xl border border-border bg-card/50 p-4">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge
                      variant="outline"
                      className={
                        report.type === "bug"
                          ? "border-destructive/40 text-destructive"
                          : report.type === "contact"
                            ? "border-amber-400/40 text-amber-200"
                            : "border-ice/30 text-ice-800"
                      }
                    >
                      {report.type}
                    </Badge>
                    <Badge variant="secondary" className="capitalize">
                      {report.status}
                    </Badge>
                    {report.severity ? (
                      <span className="text-xs text-muted-foreground">
                        Impact: {report.severity}
                      </span>
                    ) : null}
                  </div>
                  <h2 className="text-sm font-medium sm:text-base">{report.title}</h2>
                  <p className="whitespace-pre-wrap text-sm text-muted-foreground">
                    {report.message}
                  </p>
                  <p className="text-xs text-muted-foreground/80">
                    {report.createdAt.toISOString().slice(0, 16).replace("T", " ")} UTC
                    {report.pageUrl ? ` · ${report.pageUrl}` : ""}
                    {report.email ? ` · reply to ${report.email}` : ""}
                    {report.userId
                      ? ` · user ${report.userId.slice(-6)}`
                      : " · from a signed-out visitor"}
                  </p>
                </div>
              </div>
              <div className="mt-4 border-t border-border/70 pt-4">
                <AdminReportActions
                  reportId={report.id}
                  initialStatus={report.status}
                  initialNote={report.adminNote}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function SummaryTile({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl border border-border bg-card/50 px-4 py-3">
      <p className="text-xs uppercase tracking-[0.15em] text-muted-foreground">{label}</p>
      <p className="mt-1 text-2xl font-semibold">{value}</p>
    </div>
  );
}

function FilterLink({
  href,
  label,
  active,
}: {
  href: string;
  label: string;
  active: boolean;
}) {
  return (
    <Link
      href={href}
      className={`rounded-lg border px-3 py-1.5 text-sm capitalize transition-colors ${
        active
          ? "border-ice/40 bg-ice/10 text-ice-800"
          : "border-border text-muted-foreground hover:bg-accent hover:text-foreground"
      }`}
    >
      {label}
    </Link>
  );
}

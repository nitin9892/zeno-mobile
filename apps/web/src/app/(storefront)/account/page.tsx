import Link from "next/link";
import { ArrowRight, RefreshCw, SearchCheck, Shield, Wrench } from "lucide-react";
import { Badge, Card, CardContent } from "@platform/ui";
import { getViewerContext } from "@/lib/auth/dal";
import { getCustomerPortalData } from "@/features/customer-portal/queries";
import { AccountPortalClient } from "./account-portal-client";

export const dynamic = "force-dynamic";

export default async function AccountPage() {
  const viewer = await getViewerContext();

  if (!viewer) {
    return (
      <div className="mx-auto max-w-4xl space-y-6 px-4 py-12 sm:px-6 lg:px-8">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Customer Account Hub</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Sign in to view orders, approve repair or buyback quotes, manage active warranties, and receive live updates. Guest customers can also track repairs and exchanges using verification codes.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Card>
            <CardContent className="space-y-4 p-6">
              <h2 className="text-lg font-semibold">Sign In or Create Account</h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Access your full device warranty vault, claim history, and real-time notifications.
              </p>
              <div className="flex flex-wrap gap-3">
                <Link
                  href="/login?next=/account"
                  className="inline-flex h-10 items-center gap-2 rounded-lg bg-[var(--accent-primary)] px-4 text-sm font-medium text-[var(--accent-primary-fg)]"
                >
                  Sign In
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/register"
                  className="inline-flex h-10 items-center rounded-lg border border-[var(--border-default)] px-4 text-sm font-medium"
                >
                  Create Account
                </Link>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="space-y-3 p-6">
              <h2 className="text-lg font-semibold">Guest Verification Tools</h2>
              <p className="text-xs text-[var(--text-secondary)]">
                No account needed to verify repairs or exchange offers with your mobile number.
              </p>
              <div className="flex flex-col gap-2 text-xs font-medium">
                <Link
                  href="/track-repair"
                  className="inline-flex items-center gap-2 text-[var(--text-primary)] hover:underline"
                >
                  <SearchCheck className="h-4 w-4 text-[var(--accent-champagne)]" />
                  Track Repair Status &amp; Quotes
                </Link>
                <Link
                  href="/exchange"
                  className="inline-flex items-center gap-2 text-[var(--text-primary)] hover:underline"
                >
                  <RefreshCw className="h-4 w-4 text-[var(--accent-champagne)]" />
                  Track Buyback Valuation Offer
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  const portalData = await getCustomerPortalData(viewer.userId);
  const canAdmin =
    viewer.isOrgOwner ||
    viewer.orgRole === "accountant" ||
    viewer.branchMemberships.some((b) => b.role === "branch_manager");
  const canStaff =
    viewer.isOrgOwner ||
    viewer.branchMemberships.some((b) =>
      ["branch_manager", "sales_executive", "inventory_manager", "accountant"].includes(b.role)
    );
  const canTech = viewer.branchMemberships.some((b) => b.role === "technician");

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-3xl font-semibold tracking-tight">
              {viewer.fullName ?? viewer.email}
            </h1>
            {viewer.orgRole ? <Badge variant="champagne">{viewer.orgRole}</Badge> : null}
          </div>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            {viewer.email} · Orders, repair bookings, buyback offers, warranty claims, and live notifications.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {canAdmin ? (
            <Link
              href="/admin"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--border-default)] px-3 text-xs font-medium hover:bg-[var(--surface-elevated)]"
            >
              <Shield className="h-3.5 w-3.5 text-[var(--accent-champagne)]" />
              Admin Portal
            </Link>
          ) : null}
          {canStaff ? (
            <Link
              href="/staff"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--border-default)] px-3 text-xs font-medium hover:bg-[var(--surface-elevated)]"
            >
              Staff Desk
            </Link>
          ) : null}
          {canTech ? (
            <Link
              href="/technician"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--border-default)] px-3 text-xs font-medium hover:bg-[var(--surface-elevated)]"
            >
              <Wrench className="h-3.5 w-3.5" />
              Technician Portal
            </Link>
          ) : null}
        </div>
      </div>

      <AccountPortalClient userId={viewer.userId} initialData={portalData} />
    </div>
  );
}

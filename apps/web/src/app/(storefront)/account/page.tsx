import Link from "next/link";
import { requireViewer } from "@/lib/auth/dal";
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle, buttonVariants } from "@platform/ui";

export default async function AccountPage() {
  const viewer = await requireViewer("/account");

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            {viewer.fullName || viewer.email || "Account"}
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            {viewer.email}
          </p>
        </div>

        <form action="/auth/signout" method="post">
          <Button type="submit" variant="outline" size="md">
            Sign Out
          </Button>
        </form>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Assigned Operational Access</CardTitle>
            <CardDescription>
              Authoritative roles and branch assignments verified via PostgreSQL RLS.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            {viewer.isOrgOwner ? (
              <div className="flex items-center justify-between">
                <span>Organization Role</span>
                <Badge variant="champagne">Owner (All Branches)</Badge>
              </div>
            ) : null}
            {viewer.branchMemberships.length > 0 ? (
              <ul className="space-y-2">
                {viewer.branchMemberships.map((bm) => (
                  <li
                    key={bm.branchId}
                    className="flex items-center justify-between rounded-lg border border-[var(--border-subtle)] px-3 py-2"
                  >
                    <div>
                      <p className="font-medium">{bm.branchName}</p>
                      <p className="font-mono text-xs text-[var(--text-muted)]">{bm.branchCode}</p>
                    </div>
                    <Badge variant="neutral">{bm.role.replace("_", " ")}</Badge>
                  </li>
                ))}
              </ul>
            ) : !viewer.isOrgOwner ? (
              <p className="text-[var(--text-secondary)]">Customer Account</p>
            ) : null}

            {viewer.defaultPortalPath !== "/account" ? (
              <div className="pt-2">
                <Link
                  href={viewer.defaultPortalPath}
                  className={buttonVariants({ variant: "primary", size: "md" })}
                >
                  Open Assigned Portal
                </Link>
              </div>
            ) : null}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Customer History</CardTitle>
            <CardDescription>
              Orders, repairs, exchange requests, and warranties link here across Stages 5–8.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            <Link href="/track-repair" className={buttonVariants({ variant: "outline", size: "sm" })}>
              Track Repair
            </Link>
            <Link href="/exchange" className={buttonVariants({ variant: "outline", size: "sm" })}>
              Exchange Device
            </Link>
            <Link href="/store" className={buttonVariants({ variant: "outline", size: "sm" })}>
              Browse Store
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

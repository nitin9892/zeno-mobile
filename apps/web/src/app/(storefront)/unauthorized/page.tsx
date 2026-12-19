import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, buttonVariants } from "@platform/ui";
import { getViewerContext } from "@/lib/auth/dal";

export default async function UnauthorizedPage() {
  const viewer = await getViewerContext();

  return (
    <div className="mx-auto max-w-lg px-4 py-16 sm:px-6">
      <Card>
        <CardHeader>
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--status-danger-bg)] text-[var(--status-danger-fg)]">
            <ShieldAlert className="h-5 w-5" aria-hidden="true" />
          </div>
          <CardTitle className="mt-3 text-xl">Access Restricted</CardTitle>
          <CardDescription>
            Your account does not hold the required role or branch permission to access this portal.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          <Link href="/" className={buttonVariants({ variant: "primary", size: "md" })}>
            Go to Storefront
          </Link>
          {viewer ? (
            <Link
              href={viewer.defaultPortalPath}
              className={buttonVariants({ variant: "outline", size: "md" })}
            >
              Open My Portal
            </Link>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}

import Link from "next/link";
import { Lock } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, buttonVariants } from "@platform/ui";
import { getViewerContext } from "@/lib/auth/dal";

export default async function UnauthorizedPage() {
  const viewer = await getViewerContext();

  return (
    <div className="mx-auto max-w-lg px-4 py-16 sm:px-6">
      <Card>
        <CardHeader>
          <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[var(--status-danger-bg)] text-[var(--status-danger-fg)]">
            <Lock className="h-5 w-5" aria-hidden="true" />
          </div>
          <CardTitle className="mt-3 text-xl">Work Access Restricted</CardTitle>
          <CardDescription>
            This section is not part of your assigned shop work scope.
            {viewer?.activeBranch
              ? ` Active login: ${viewer.activeBranch.branchName} (${viewer.activeBranch.role.replace(/_/g, " ")}).`
              : " Ask the Owner if you need access."}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          {viewer ? (
            <Link
              href={viewer.defaultPortalPath}
              className={buttonVariants({ variant: "signal", size: "lg" })}
            >
              Open My Assigned Workspace
            </Link>
          ) : null}
          <Link href="/" className={buttonVariants({ variant: "outline", size: "lg" })}>
            Go to Storefront
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}

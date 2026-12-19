import { redirect } from "next/navigation";
import { getViewerContext, sanitizeNextPath } from "@/lib/auth/dal";
import { LoginForm } from "./login-form";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;
  const viewer = await getViewerContext();

  if (viewer) {
    redirect(sanitizeNextPath(next, viewer.defaultPortalPath));
  }

  return (
    <div className="mx-auto max-w-md px-4 py-12 sm:px-6">
      <LoginForm nextPath={next ? sanitizeNextPath(next) : undefined} />
    </div>
  );
}

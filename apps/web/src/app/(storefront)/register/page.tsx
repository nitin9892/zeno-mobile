import { redirect } from "next/navigation";
import { getViewerContext } from "@/lib/auth/dal";
import { RegisterForm } from "./register-form";

export default async function RegisterPage() {
  const viewer = await getViewerContext();
  if (viewer) {
    redirect(viewer.defaultPortalPath);
  }

  return (
    <div className="mx-auto max-w-md px-4 py-12 sm:px-6">
      <RegisterForm />
    </div>
  );
}

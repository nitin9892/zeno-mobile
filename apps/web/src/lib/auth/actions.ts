"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { loginSchema, registerSchema } from "@platform/validation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  ACTIVE_BRANCH_COOKIE,
  getViewerContext,
  sanitizeNextPath,
} from "@/lib/auth/dal";

export interface AuthFormState {
  error?: string;
  success?: string;
}

export async function loginAction(
  _prev: AuthFormState,
  formData: FormData
): Promise<AuthFormState> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
    next: formData.get("next") || undefined,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid login credentials" };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error) {
    return { error: "Invalid email or password" };
  }

  const viewer = await getViewerContext();
  const destination = parsed.data.next
    ? sanitizeNextPath(parsed.data.next, viewer?.defaultPortalPath ?? "/account")
    : viewer?.defaultPortalPath ?? "/account";

  revalidatePath("/", "layout");
  redirect(destination);
}

export async function registerAction(
  _prev: AuthFormState,
  formData: FormData
): Promise<AuthFormState> {
  const parsed = registerSchema.safeParse({
    fullName: formData.get("fullName"),
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Please review your details" };
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: {
        full_name: parsed.data.fullName,
      },
    },
  });

  if (error) {
    return { error: error.message };
  }

  if (data.session) {
    revalidatePath("/", "layout");
    redirect("/account");
  }

  return {
    success: "Account created. Please verify your email address before signing in.",
  };
}

export async function switchActiveBranchAction(branchId: string, currentPath: string) {
  const viewer = await getViewerContext();
  if (!viewer) return;

  const hasAccess = viewer.branchMemberships.some((b) => b.branchId === branchId);
  if (!hasAccess) return;

  const cookieStore = await cookies();
  cookieStore.set(ACTIVE_BRANCH_COOKIE, branchId, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });

  revalidatePath(sanitizeNextPath(currentPath, "/staff"));
}

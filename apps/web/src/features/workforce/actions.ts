"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@supabase/supabase-js";
import {
  computeWorkModuleOverrides,
  WORK_MODULE_DEFINITIONS,
  type WorkModuleId,
} from "@platform/business-logic";
import type { Database, PermissionKey } from "@platform/types";
import {
  assignStaffBranchSchema,
  assignWorkScopeSchema,
  permissionOverrideSchema,
} from "@platform/validation";
import { getPublicEnv } from "@/lib/env";
import { requirePortalAccess, viewerHasBranchPermission } from "@/lib/auth/dal";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export interface WorkforceActionState {
  error?: string;
  success?: string;
}

function revalidateAllPortalRoutes() {
  revalidatePath("/admin/staff");
  revalidatePath("/admin");
  revalidatePath("/staff");
  revalidatePath("/staff/phones");
  revalidatePath("/staff/sales");
  revalidatePath("/staff/orders");
  revalidatePath("/staff/customers");
  revalidatePath("/staff/inventory");
  revalidatePath("/staff/quotations");
  revalidatePath("/technician");
  revalidatePath("/technician/jobs");
}

export async function assignStaffBranchAction(
  _prev: WorkforceActionState,
  formData: FormData
): Promise<WorkforceActionState> {
  const viewer = await requirePortalAccess("admin");
  const parsed = assignStaffBranchSchema.safeParse({
    branchId: formData.get("branchId"),
    userEmail: formData.get("userEmail"),
    role: formData.get("role"),
    isActive: formData.get("isActive") !== "off",
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid staff assignment." };
  }

  if (!viewerHasBranchPermission(viewer, parsed.data.branchId, "staff.manage")) {
    return { error: "Missing staff.manage permission for this branch." };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.rpc("upsert_branch_staff_assignment", {
    p_branch_id: parsed.data.branchId,
    p_user_email: parsed.data.userEmail,
    p_role: parsed.data.role,
    p_is_active: parsed.data.isActive,
  });

  if (error) {
    return { error: error.message };
  }

  revalidateAllPortalRoutes();
  return { success: `Assigned ${parsed.data.userEmail} as ${parsed.data.role.replace(/_/g, " ")}.` };
}

export async function assignStaffWorkScopeAction(input: {
  branchId: string;
  userEmail: string;
  fullName?: string;
  newPassword?: string;
  role: "branch_manager" | "sales_executive" | "inventory_manager" | "accountant" | "technician";
  modules: WorkModuleId[];
  isActive?: boolean;
}): Promise<WorkforceActionState> {
  const viewer = await requirePortalAccess("admin");
  const parsed = assignWorkScopeSchema.safeParse(input);

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Please review employee details and work selections." };
  }

  if (!viewerHasBranchPermission(viewer, parsed.data.branchId, "staff.manage")) {
    return { error: "Missing staff.manage permission for this branch." };
  }

  if (parsed.data.role === "branch_manager" && !viewer.isOrgOwner) {
    return { error: "Only the Owner can assign a Branch Manager." };
  }

  if (parsed.data.role !== "technician" && parsed.data.modules.length === 0) {
    return { error: "Select at least one work module for this employee." };
  }

  let createdNeedsVerification = false;
  if (parsed.data.newPassword && parsed.data.newPassword.length >= 8) {
    const { supabaseUrl, supabaseKey } = getPublicEnv();
    const signupClient = createClient<Database>(supabaseUrl, supabaseKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const displayName =
      parsed.data.fullName?.trim() || parsed.data.userEmail.split("@")[0] || "Team Staff";

    const { data: signupData, error: signupError } = await signupClient.auth.signUp({
      email: parsed.data.userEmail,
      password: parsed.data.newPassword,
      options: {
        data: {
          full_name: displayName,
        },
      },
    });

    if (signupError && !signupError.message.toLowerCase().includes("already")) {
      return { error: signupError.message };
    }

    if (
      signupData?.user &&
      !signupData.session &&
      Array.isArray(signupData.user.identities) &&
      signupData.user.identities.length > 0
    ) {
      createdNeedsVerification = true;
    }
  }

  const supabase = await createSupabaseServerClient();
  const { data: rolePermRows, error: rpError } = await supabase
    .from("role_permissions")
    .select("permission_key")
    .eq("role", parsed.data.role);

  if (rpError) {
    return { error: rpError.message };
  }

  const roleDefaults = (rolePermRows ?? []).map((r) => r.permission_key as PermissionKey);
  const { granted, revoked } = computeWorkModuleOverrides({
    role: parsed.data.role,
    roleDefaults,
    selectedModules: parsed.data.modules,
  });

  const moduleLabels = WORK_MODULE_DEFINITIONS.filter((m) =>
    parsed.data.role === "technician"
      ? m.id === "repair_bench"
      : parsed.data.modules.includes(m.id)
  ).map((m) => m.label);

  const summary = `Assigned ${parsed.data.userEmail.toLowerCase()}: ${moduleLabels.join(", ")}`;

  const { error } = await supabase.rpc("assign_staff_work_scope", {
    p_branch_id: parsed.data.branchId,
    p_user_email: parsed.data.userEmail,
    p_role: parsed.data.role,
    p_granted_permissions: granted,
    p_revoked_permissions: revoked,
    p_is_active: parsed.data.isActive,
    p_summary: summary,
  });

  if (error) {
    return { error: error.message };
  }

  revalidateAllPortalRoutes();

  const workList = moduleLabels.join(", ");
  if (createdNeedsVerification) {
    return {
      success: `Created login & assigned ${parsed.data.userEmail} (${workList}). Ask them to verify their email link once, then sign in.`,
    };
  }

  return {
    success: `Saved work access for ${parsed.data.userEmail}: ${workList}.`,
  };
}

export async function toggleBranchMembershipActiveAction(
  membershipId: string,
  nextActive: boolean
): Promise<WorkforceActionState> {
  await requirePortalAccess("admin");
  const supabase = await createSupabaseServerClient();

  const { error } = await supabase
    .from("branch_memberships")
    .update({ is_active: nextActive })
    .eq("id", membershipId);

  if (error) return { error: error.message };
  revalidateAllPortalRoutes();
  return { success: nextActive ? "Staff access re-activated." : "Staff branch access paused." };
}

export async function setBranchPermissionOverrideAction(input: {
  membershipId: string;
  permissionKey: string;
  effect: "grant" | "revoke" | "clear";
}): Promise<WorkforceActionState> {
  await requirePortalAccess("admin");
  const parsed = permissionOverrideSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid permission override." };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.rpc("set_branch_permission_override", {
    p_membership_id: parsed.data.membershipId,
    p_permission_key: parsed.data.permissionKey,
    p_effect: parsed.data.effect,
  });

  if (error) return { error: error.message };
  revalidateAllPortalRoutes();
  return {
    success: `Updated override for ${parsed.data.permissionKey} (${parsed.data.effect}).`,
  };
}

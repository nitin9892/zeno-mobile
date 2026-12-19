"use server";

import { revalidatePath } from "next/cache";
import {
  assignStaffBranchSchema,
  permissionOverrideSchema,
} from "@platform/validation";
import { requirePortalAccess, viewerHasBranchPermission } from "@/lib/auth/dal";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export interface WorkforceActionState {
  error?: string;
  success?: string;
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

  revalidatePath("/admin/staff");
  revalidatePath("/staff");
  return { success: `Assigned ${parsed.data.userEmail} as ${parsed.data.role.replace(/_/g, " ")}.` };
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
  revalidatePath("/admin/staff");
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
  revalidatePath("/admin/staff");
  return {
    success: `Updated override for ${parsed.data.permissionKey} (${parsed.data.effect}).`,
  };
}

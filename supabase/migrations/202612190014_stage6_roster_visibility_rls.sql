-- ============================================================================
-- Stage 6 Follow-up: Allow repair intake/QC staff on a branch to see active
-- branch technicians/QC leads in assignment dropdowns via clean RLS.
-- ============================================================================

CREATE OR REPLACE FUNCTION private.can_view_profile(p_profile_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT p_profile_id = (SELECT auth.uid())
  OR EXISTS (
    SELECT 1
    FROM public.branch_memberships target_bm
    WHERE target_bm.user_id = p_profile_id
      AND (
        private.is_org_owner(target_bm.organization_id)
        OR private.has_branch_permission(target_bm.branch_id, 'staff.view')
        OR (
          target_bm.is_active = true
          AND target_bm.role IN ('technician', 'branch_manager')
          AND (
            private.has_branch_permission(target_bm.branch_id, 'repairs.intake')
            OR private.has_branch_permission(target_bm.branch_id, 'repairs.qc')
          )
        )
      )
  )
  OR EXISTS (
    SELECT 1
    FROM public.organization_memberships target_om
    WHERE target_om.user_id = p_profile_id
      AND private.is_org_owner(target_om.organization_id)
  );
$$;

DROP POLICY IF EXISTS branch_memberships_select ON public.branch_memberships;
CREATE POLICY branch_memberships_select ON public.branch_memberships
  FOR SELECT TO authenticated
  USING (
    user_id = (SELECT auth.uid())
    OR (SELECT private.has_branch_permission(branch_id, 'staff.view'))
    OR (
      is_active = true
      AND role IN ('technician', 'branch_manager')
      AND (
        (SELECT private.has_branch_permission(branch_id, 'repairs.intake'))
        OR (SELECT private.has_branch_permission(branch_id, 'repairs.qc'))
      )
    )
  );

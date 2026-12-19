-- ============================================================================
-- Stage 7: Staff Activity Ledger, Multi-Branch Assignments, Per-Branch
-- Permission Overrides & Anti-Escalation Safeguards
-- ============================================================================

-- 1. Staff Activity Ledger (Append-Only)
CREATE TABLE IF NOT EXISTS public.staff_activity (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  branch_id uuid NOT NULL REFERENCES public.branches(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  activity_type text NOT NULL CHECK (
    activity_type IN (
      'pos_sale', 'order_fulfillment', 'repair_intake', 'repair_diagnosis',
      'repair_qc', 'repair_handover', 'transfer_action', 'permission_change', 'staff_assignment'
    )
  ),
  reference_id text,
  summary text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS staff_activity_org_created_idx ON public.staff_activity (organization_id, created_at DESC);
CREATE INDEX IF NOT EXISTS staff_activity_branch_created_idx ON public.staff_activity (branch_id, created_at DESC);
CREATE INDEX IF NOT EXISTS staff_activity_user_idx ON public.staff_activity (user_id, created_at DESC);

DROP TRIGGER IF EXISTS trg_staff_activity_immutable ON public.staff_activity;
CREATE TRIGGER trg_staff_activity_immutable
  BEFORE UPDATE OR DELETE ON public.staff_activity
  FOR EACH ROW EXECUTE FUNCTION private.prevent_ledger_mutation();

ALTER TABLE public.staff_activity ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff_activity FORCE ROW LEVEL SECURITY;

REVOKE ALL ON public.staff_activity FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT ON public.staff_activity TO authenticated;

CREATE POLICY staff_activity_auth_select ON public.staff_activity
  FOR SELECT TO authenticated
  USING (
    user_id = (SELECT auth.uid())
    OR (SELECT private.has_org_permission(organization_id, 'staff.view'))
    OR (SELECT private.has_branch_permission(branch_id, 'staff.view'))
    OR (SELECT private.has_branch_permission(branch_id, 'analytics.view_branch'))
  );

CREATE POLICY staff_activity_auth_insert ON public.staff_activity
  FOR INSERT TO authenticated
  WITH CHECK (
    (SELECT private.has_branch_permission(branch_id, 'staff.manage'))
    OR (
      user_id = (SELECT auth.uid())
      AND (SELECT private.has_branch_permission(branch_id, 'branches.view'))
    )
  );

-- 2. Resolve Registered Employee User ID by Email (Strictly Scoped to staff.manage)
CREATE OR REPLACE FUNCTION private.resolve_staff_user_by_email(
  p_branch_id uuid,
  p_email text
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_user_id uuid;
BEGIN
  IF NOT private.has_branch_permission(p_branch_id, 'staff.manage') THEN
    RAISE EXCEPTION 'Missing staff.manage permission for target branch';
  END IF;

  SELECT id INTO v_user_id
  FROM auth.users
  WHERE lower(email) = lower(trim(COALESCE(p_email, '')))
  LIMIT 1;

  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'No registered platform account found for "%". Ask the employee to register first.', trim(p_email);
  END IF;

  INSERT INTO public.profiles (id) VALUES (v_user_id) ON CONFLICT (id) DO NOTHING;
  RETURN v_user_id;
END;
$$;

REVOKE ALL ON FUNCTION private.resolve_staff_user_by_email(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION private.resolve_staff_user_by_email(uuid, text) TO authenticated;

-- 3. Staff Branch Assignment & Permission Override RPCs (SECURITY INVOKER)
CREATE OR REPLACE FUNCTION public.upsert_branch_staff_assignment(
  p_branch_id uuid,
  p_user_email text,
  p_role public.app_role,
  p_is_active boolean DEFAULT true
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_org_id uuid;
  v_target_user_id uuid;
  v_membership_id uuid;
  v_is_owner boolean;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;

  SELECT organization_id INTO v_org_id FROM public.branches WHERE id = p_branch_id;
  IF v_org_id IS NULL THEN RAISE EXCEPTION 'Branch not found'; END IF;

  IF NOT private.has_branch_permission(p_branch_id, 'staff.manage') THEN
    RAISE EXCEPTION 'Missing staff.manage permission for selected branch';
  END IF;

  IF p_role NOT IN ('branch_manager', 'sales_executive', 'inventory_manager', 'accountant', 'technician') THEN
    RAISE EXCEPTION 'Branch assignment role must be branch_manager, sales_executive, inventory_manager, accountant, or technician';
  END IF;

  v_is_owner := private.is_org_owner(v_org_id);
  IF p_role = 'branch_manager' AND NOT v_is_owner THEN
    RAISE EXCEPTION 'Only Organization Owners may assign or modify Branch Managers';
  END IF;

  v_target_user_id := private.resolve_staff_user_by_email(p_branch_id, p_user_email);

  INSERT INTO public.branch_memberships (
    organization_id, branch_id, user_id, role, is_active
  ) VALUES (
    v_org_id, p_branch_id, v_target_user_id, p_role, COALESCE(p_is_active, true)
  )
  ON CONFLICT (branch_id, user_id) DO UPDATE
    SET role = EXCLUDED.role,
        is_active = EXCLUDED.is_active
  RETURNING id INTO v_membership_id;

  INSERT INTO public.staff_activity (
    organization_id, branch_id, user_id, activity_type, reference_id, summary
  ) VALUES (
    v_org_id, p_branch_id, v_uid, 'staff_assignment', v_membership_id::text,
    'Assigned ' || lower(trim(p_user_email)) || ' as ' || p_role::text ||
    CASE WHEN COALESCE(p_is_active, true) THEN ' (active)' ELSE ' (inactive)' END
  );

  RETURN jsonb_build_object('membership_id', v_membership_id, 'user_id', v_target_user_id);
END;
$$;

CREATE OR REPLACE FUNCTION public.set_branch_permission_override(
  p_membership_id uuid,
  p_permission_key text,
  p_effect text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_bm public.branch_memberships%ROWTYPE;
  v_is_owner boolean;
  v_perm_exists boolean;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
  IF p_effect NOT IN ('grant', 'revoke', 'clear') THEN
    RAISE EXCEPTION 'Effect must be grant, revoke, or clear';
  END IF;

  SELECT * INTO v_bm FROM public.branch_memberships WHERE id = p_membership_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Branch membership not found'; END IF;

  IF NOT private.has_branch_permission(v_bm.branch_id, 'staff.manage') THEN
    RAISE EXCEPTION 'Missing staff.manage permission for branch';
  END IF;

  SELECT EXISTS (
    SELECT 1 FROM public.role_permissions WHERE permission_key = p_permission_key
  ) INTO v_perm_exists;
  IF NOT v_perm_exists THEN
    RAISE EXCEPTION 'Unknown permission key %', p_permission_key;
  END IF;

  -- Prevent privilege escalation: non-owners cannot grant permissions they do not possess
  v_is_owner := private.is_org_owner(v_bm.organization_id);
  IF NOT v_is_owner AND p_effect = 'grant' THEN
    IF NOT private.has_branch_permission(v_bm.branch_id, p_permission_key) THEN
      RAISE EXCEPTION 'Privilege escalation denied: cannot grant permission (%) you do not hold', p_permission_key;
    END IF;
    IF p_permission_key IN ('branches.manage', 'settings.manage', 'analytics.view_org') THEN
      RAISE EXCEPTION 'Only Organization Owners may grant organization governance permissions';
    END IF;
  END IF;

  IF p_effect = 'clear' THEN
    DELETE FROM public.branch_membership_permissions
    WHERE branch_membership_id = v_bm.id AND permission_key = p_permission_key;
  ELSE
    INSERT INTO public.branch_membership_permissions (
      branch_membership_id, permission_key, effect, granted_by
    ) VALUES (
      v_bm.id, p_permission_key, p_effect::public.permission_effect, v_uid
    )
    ON CONFLICT (branch_membership_id, permission_key) DO UPDATE
      SET effect = EXCLUDED.effect,
          granted_by = v_uid;
  END IF;

  INSERT INTO public.staff_activity (
    organization_id, branch_id, user_id, activity_type, reference_id, summary
  ) VALUES (
    v_bm.organization_id, v_bm.branch_id, v_uid, 'permission_change', v_bm.id::text,
    'Permission override ' || p_effect || ': ' || p_permission_key
  );

  RETURN jsonb_build_object('membership_id', v_bm.id, 'permission_key', p_permission_key, 'effect', p_effect);
END;
$$;

REVOKE ALL ON FUNCTION public.upsert_branch_staff_assignment(uuid, text, public.app_role, boolean) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.set_branch_permission_override(uuid, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.upsert_branch_staff_assignment(uuid, text, public.app_role, boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public.set_branch_permission_override(uuid, text, text) TO authenticated;

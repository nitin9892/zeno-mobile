-- ============================================================================
-- Stage 16: Work-Scoped Staff Isolation, Repair Customer Scoping,
-- Directory Email Lookup & Atomic Work Assignment RPC
-- ============================================================================

-- 1. Allow Repair Desk staff with repairs.intake/quote/qc/handover to view
--    ONLY the customers tied to repair tickets at their permitted branch,
--    and allow walk-in repair intake without requiring retail customers.write.
CREATE OR REPLACE FUNCTION private.staff_has_customer_activity(p_customer_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.orders o
    WHERE o.customer_id = p_customer_id
      AND (SELECT private.has_branch_permission(o.branch_id, 'customers.read'))
  ) OR EXISTS (
    SELECT 1 FROM public.sales s
    WHERE s.customer_id = p_customer_id
      AND (SELECT private.has_branch_permission(s.branch_id, 'customers.read'))
  ) OR EXISTS (
    SELECT 1 FROM public.repair_tickets rt
    WHERE rt.customer_id = p_customer_id
      AND (
        (SELECT private.has_branch_permission(rt.branch_id, 'repairs.intake'))
        OR (SELECT private.has_branch_permission(rt.branch_id, 'repairs.quote'))
        OR (SELECT private.has_branch_permission(rt.branch_id, 'repairs.qc'))
        OR (SELECT private.has_branch_permission(rt.branch_id, 'repairs.handover'))
      )
  );
$$;

CREATE OR REPLACE FUNCTION private.resolve_customer_for_branch(
  p_branch_id uuid,
  p_full_name text,
  p_phone text,
  p_email text DEFAULT NULL,
  p_gstin text DEFAULT NULL,
  p_notes text DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_org_id uuid;
  v_digits text;
  v_normalized_phone text;
  v_customer_id uuid;
BEGIN
  IF NOT (
    private.has_branch_permission(p_branch_id, 'customers.write')
    OR private.has_branch_permission(p_branch_id, 'pos.create_sale')
    OR private.has_branch_permission(p_branch_id, 'repairs.intake')
  ) THEN
    RAISE EXCEPTION 'Permission denied to manage customers at this branch';
  END IF;

  SELECT organization_id INTO v_org_id FROM public.branches WHERE id = p_branch_id;
  IF v_org_id IS NULL THEN RAISE EXCEPTION 'Branch not found'; END IF;

  v_digits := right(regexp_replace(COALESCE(p_phone, ''), '\D', '', 'g'), 10);
  IF v_digits !~ '^[6-9][0-9]{9}$' THEN
    RAISE EXCEPTION 'Valid 10-digit Indian mobile number is required';
  END IF;
  v_normalized_phone := '+91' || v_digits;

  INSERT INTO public.customers (
    organization_id, primary_branch_id, full_name, phone, email, gstin, notes
  ) VALUES (
    v_org_id,
    p_branch_id,
    trim(p_full_name),
    v_normalized_phone,
    NULLIF(trim(COALESCE(p_email, '')), ''),
    NULLIF(upper(trim(COALESCE(p_gstin, ''))), ''),
    NULLIF(trim(COALESCE(p_notes, '')), '')
  )
  ON CONFLICT (organization_id, phone) DO UPDATE
    SET full_name = EXCLUDED.full_name,
        email = COALESCE(EXCLUDED.email, public.customers.email),
        gstin = COALESCE(EXCLUDED.gstin, public.customers.gstin),
        notes = COALESCE(EXCLUDED.notes, public.customers.notes)
  RETURNING id INTO v_customer_id;

  RETURN v_customer_id;
END;
$$;

-- 2. Return staff email addresses strictly scoped to callers with staff.view
CREATE OR REPLACE FUNCTION public.get_branch_staff_directory_emails(
  p_branch_id uuid DEFAULT NULL
)
RETURNS TABLE(user_id uuid, email text, email_confirmed boolean)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  WITH permitted_users AS (
    SELECT bm.user_id
    FROM public.branch_memberships bm
    WHERE (p_branch_id IS NULL OR bm.branch_id = p_branch_id)
      AND (
        private.is_org_owner(bm.organization_id)
        OR private.has_branch_permission(bm.branch_id, 'staff.view')
      )
    UNION
    SELECT om.user_id
    FROM public.organization_memberships om
    WHERE p_branch_id IS NULL
      AND private.is_org_owner(om.organization_id)
  )
  SELECT DISTINCT
    u.id AS user_id,
    u.email::text AS email,
    (u.email_confirmed_at IS NOT NULL) AS email_confirmed
  FROM permitted_users pu
  JOIN auth.users u ON u.id = pu.user_id;
$$;

REVOKE ALL ON FUNCTION public.get_branch_staff_directory_emails(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_branch_staff_directory_emails(uuid) TO authenticated;

-- 3. Atomic RPC to assign branch role + exact work-scope permission overrides
CREATE OR REPLACE FUNCTION public.assign_staff_work_scope(
  p_branch_id uuid,
  p_user_email text,
  p_role public.app_role,
  p_granted_permissions text[] DEFAULT '{}',
  p_revoked_permissions text[] DEFAULT '{}',
  p_is_active boolean DEFAULT true,
  p_summary text DEFAULT NULL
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
  v_perm text;
  v_perm_exists boolean;
  v_clean_summary text;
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
  IF v_target_user_id = v_uid THEN
    RAISE EXCEPTION 'You cannot modify your own branch membership overrides';
  END IF;

  -- Validate grants and enforce anti-escalation checks
  FOREACH v_perm IN ARRAY COALESCE(p_granted_permissions, '{}')
  LOOP
    SELECT EXISTS (
      SELECT 1 FROM public.role_permissions WHERE permission_key = v_perm
    ) INTO v_perm_exists;
    IF NOT v_perm_exists THEN
      RAISE EXCEPTION 'Unknown permission key: %', v_perm;
    END IF;

    IF NOT v_is_owner THEN
      IF NOT private.has_branch_permission(p_branch_id, v_perm) THEN
        RAISE EXCEPTION 'Privilege escalation denied: cannot grant permission (%) you do not hold', v_perm;
      END IF;
      IF v_perm IN ('branches.manage', 'settings.manage', 'analytics.view_org') THEN
        RAISE EXCEPTION 'Only Organization Owners may grant organization governance permissions';
      END IF;
    END IF;
  END LOOP;

  -- Validate revokes
  FOREACH v_perm IN ARRAY COALESCE(p_revoked_permissions, '{}')
  LOOP
    SELECT EXISTS (
      SELECT 1 FROM public.role_permissions WHERE permission_key = v_perm
    ) INTO v_perm_exists;
    IF NOT v_perm_exists THEN
      RAISE EXCEPTION 'Unknown permission key: %', v_perm;
    END IF;
  END LOOP;

  INSERT INTO public.branch_memberships (
    organization_id, branch_id, user_id, role, is_active
  ) VALUES (
    v_org_id, p_branch_id, v_target_user_id, p_role, COALESCE(p_is_active, true)
  )
  ON CONFLICT (branch_id, user_id) DO UPDATE
    SET role = EXCLUDED.role,
        is_active = EXCLUDED.is_active
  RETURNING id INTO v_membership_id;

  -- Replace previous overrides with exact work scope set
  DELETE FROM public.branch_membership_permissions
  WHERE branch_membership_id = v_membership_id;

  FOREACH v_perm IN ARRAY COALESCE(p_granted_permissions, '{}')
  LOOP
    INSERT INTO public.branch_membership_permissions (
      branch_membership_id, permission_key, effect, granted_by
    ) VALUES (
      v_membership_id, v_perm, 'grant', v_uid
    )
    ON CONFLICT (branch_membership_id, permission_key) DO UPDATE
      SET effect = 'grant', granted_by = v_uid;
  END LOOP;

  FOREACH v_perm IN ARRAY COALESCE(p_revoked_permissions, '{}')
  LOOP
    INSERT INTO public.branch_membership_permissions (
      branch_membership_id, permission_key, effect, granted_by
    ) VALUES (
      v_membership_id, v_perm, 'revoke', v_uid
    )
    ON CONFLICT (branch_membership_id, permission_key) DO UPDATE
      SET effect = 'revoke', granted_by = v_uid;
  END LOOP;

  v_clean_summary := NULLIF(trim(COALESCE(p_summary, '')), '');
  IF v_clean_summary IS NULL THEN
    v_clean_summary :=
      'Assigned ' || lower(trim(p_user_email)) || ' as ' || p_role::text ||
      ' (+' || COALESCE(array_length(p_granted_permissions, 1), 0)::text ||
      ' / -' || COALESCE(array_length(p_revoked_permissions, 1), 0)::text || ')';
  END IF;

  INSERT INTO public.staff_activity (
    organization_id, branch_id, user_id, activity_type, reference_id, summary
  ) VALUES (
    v_org_id, p_branch_id, v_uid, 'staff_assignment', v_membership_id::text, v_clean_summary
  );

  RETURN jsonb_build_object('membership_id', v_membership_id, 'user_id', v_target_user_id);
END;
$$;

REVOKE ALL ON FUNCTION public.assign_staff_work_scope(uuid, text, public.app_role, text[], text[], boolean, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.assign_staff_work_scope(uuid, text, public.app_role, text[], text[], boolean, text) TO authenticated;

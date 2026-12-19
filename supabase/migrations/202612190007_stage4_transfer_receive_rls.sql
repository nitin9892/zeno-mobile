-- Allow destination branch receivers (transfers.execute on to_branch_id) to take
-- custody of in_transfer device units during an active in_transit transfer.
CREATE OR REPLACE FUNCTION private.can_receive_transfer_unit(p_unit_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.stock_transfer_items sti
    JOIN public.stock_transfers st ON st.id = sti.transfer_id
    WHERE sti.device_unit_id = p_unit_id
      AND st.status = 'in_transit'
      AND private.has_branch_permission(st.to_branch_id, 'transfers.execute')
  );
$$;

REVOKE ALL ON FUNCTION private.can_receive_transfer_unit(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION private.can_receive_transfer_unit(uuid) TO authenticated;

DROP POLICY IF EXISTS device_units_write_update ON public.device_units;
CREATE POLICY device_units_write_update ON public.device_units
  FOR UPDATE TO authenticated
  USING (
    (SELECT private.has_branch_permission(branch_id, 'inventory.adjust'))
    OR (SELECT private.has_branch_permission(branch_id, 'transfers.execute'))
    OR (status = 'in_transfer' AND (SELECT private.can_receive_transfer_unit(id)))
  )
  WITH CHECK (
    (SELECT private.has_branch_permission(branch_id, 'inventory.adjust'))
    OR (SELECT private.has_branch_permission(branch_id, 'transfers.execute'))
  );

DROP POLICY IF EXISTS device_unit_identifiers_write_update ON public.device_unit_identifiers;
CREATE POLICY device_unit_identifiers_write_update ON public.device_unit_identifiers
  FOR UPDATE TO authenticated
  USING (
    (SELECT private.has_branch_permission(branch_id, 'transfers.execute'))
    OR (SELECT private.has_branch_permission(branch_id, 'inventory.adjust'))
    OR (SELECT private.can_receive_transfer_unit(device_unit_id))
  )
  WITH CHECK (
    (SELECT private.has_branch_permission(branch_id, 'transfers.execute'))
    OR (SELECT private.has_branch_permission(branch_id, 'inventory.adjust'))
  );

DROP POLICY IF EXISTS device_unit_costs_write_update ON public.device_unit_costs;
CREATE POLICY device_unit_costs_write_update ON public.device_unit_costs
  FOR UPDATE TO authenticated
  USING (
    (SELECT private.has_branch_permission(branch_id, 'transfers.execute'))
    OR (SELECT private.has_branch_permission(branch_id, 'inventory.view_cost'))
    OR (SELECT private.can_receive_transfer_unit(device_unit_id))
  )
  WITH CHECK (
    (SELECT private.has_branch_permission(branch_id, 'transfers.execute'))
    OR (SELECT private.has_branch_permission(branch_id, 'inventory.view_cost'))
  );

-- Also ensure destination branch inventory manager can SELECT an in_transfer unit arriving to their branch
DROP POLICY IF EXISTS device_units_auth_select ON public.device_units;
CREATE POLICY device_units_auth_select ON public.device_units
  FOR SELECT TO authenticated
  USING (
    (status = 'in_stock' AND is_listed_online = true AND EXISTS (SELECT 1 FROM public.branches b WHERE b.id = branch_id AND b.is_active = true AND b.is_warehouse = false))
    OR (SELECT private.has_branch_permission(branch_id, 'inventory.read'))
    OR (status = 'in_transfer' AND (SELECT private.can_receive_transfer_unit(id)))
  );

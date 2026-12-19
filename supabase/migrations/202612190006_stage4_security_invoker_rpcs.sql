-- ============================================================================
-- Stage 4 Hardening: Convert public inventory RPCs to SECURITY INVOKER with
-- strict RLS policies + transaction-local guard on inventory_movements.
-- ============================================================================

-- 1. Guard inventory_movements inserts to transactional inventory RPCs only
CREATE OR REPLACE FUNCTION private.require_inventory_rpc_context()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  IF current_setting('app.in_inventory_rpc', true) IS DISTINCT FROM '1' THEN
    RAISE EXCEPTION 'inventory_movements can only be recorded via transactional inventory RPCs';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_inventory_movements_rpc_guard ON public.inventory_movements;
CREATE TRIGGER trg_inventory_movements_rpc_guard
  BEFORE INSERT ON public.inventory_movements
  FOR EACH ROW EXECUTE FUNCTION private.require_inventory_rpc_context();

-- 2. Grant authenticated write privileges governed strictly by RLS
GRANT INSERT, UPDATE ON public.device_units, public.device_unit_identifiers, public.device_unit_costs,
  public.inventory_balances, public.stock_transfers, public.stock_transfer_items TO authenticated;
GRANT INSERT ON public.inventory_movements TO authenticated;

CREATE POLICY device_units_write_insert ON public.device_units
  FOR INSERT TO authenticated
  WITH CHECK ((SELECT private.has_branch_permission(branch_id, 'purchases.manage'))
    OR (SELECT private.has_branch_permission(branch_id, 'inventory.adjust')));

CREATE POLICY device_units_write_update ON public.device_units
  FOR UPDATE TO authenticated
  USING ((SELECT private.has_branch_permission(branch_id, 'inventory.adjust'))
    OR (SELECT private.has_branch_permission(branch_id, 'transfers.execute')))
  WITH CHECK ((SELECT private.has_branch_permission(branch_id, 'inventory.adjust'))
    OR (SELECT private.has_branch_permission(branch_id, 'transfers.execute')));

CREATE POLICY device_unit_identifiers_write_insert ON public.device_unit_identifiers
  FOR INSERT TO authenticated
  WITH CHECK ((SELECT private.has_branch_permission(branch_id, 'purchases.manage'))
    OR (SELECT private.has_branch_permission(branch_id, 'inventory.adjust')));

CREATE POLICY device_unit_identifiers_write_update ON public.device_unit_identifiers
  FOR UPDATE TO authenticated
  USING ((SELECT private.has_branch_permission(branch_id, 'transfers.execute'))
    OR (SELECT private.has_branch_permission(branch_id, 'inventory.adjust')))
  WITH CHECK ((SELECT private.has_branch_permission(branch_id, 'transfers.execute'))
    OR (SELECT private.has_branch_permission(branch_id, 'inventory.adjust')));

CREATE POLICY device_unit_costs_write_insert ON public.device_unit_costs
  FOR INSERT TO authenticated
  WITH CHECK ((SELECT private.has_branch_permission(branch_id, 'purchases.manage')));

CREATE POLICY device_unit_costs_write_update ON public.device_unit_costs
  FOR UPDATE TO authenticated
  USING ((SELECT private.has_branch_permission(branch_id, 'transfers.execute'))
    OR (SELECT private.has_branch_permission(branch_id, 'inventory.view_cost')))
  WITH CHECK ((SELECT private.has_branch_permission(branch_id, 'transfers.execute'))
    OR (SELECT private.has_branch_permission(branch_id, 'inventory.view_cost')));

CREATE POLICY inventory_balances_write_insert ON public.inventory_balances
  FOR INSERT TO authenticated
  WITH CHECK ((SELECT private.has_branch_permission(branch_id, 'purchases.manage'))
    OR (SELECT private.has_branch_permission(branch_id, 'inventory.adjust'))
    OR (SELECT private.has_branch_permission(branch_id, 'transfers.execute')));

CREATE POLICY inventory_balances_write_update ON public.inventory_balances
  FOR UPDATE TO authenticated
  USING ((SELECT private.has_branch_permission(branch_id, 'purchases.manage'))
    OR (SELECT private.has_branch_permission(branch_id, 'inventory.adjust'))
    OR (SELECT private.has_branch_permission(branch_id, 'transfers.execute')))
  WITH CHECK ((SELECT private.has_branch_permission(branch_id, 'purchases.manage'))
    OR (SELECT private.has_branch_permission(branch_id, 'inventory.adjust'))
    OR (SELECT private.has_branch_permission(branch_id, 'transfers.execute')));

CREATE POLICY inventory_movements_write_insert ON public.inventory_movements
  FOR INSERT TO authenticated
  WITH CHECK ((SELECT private.has_branch_permission(branch_id, 'purchases.manage'))
    OR (SELECT private.has_branch_permission(branch_id, 'inventory.adjust'))
    OR (SELECT private.has_branch_permission(branch_id, 'transfers.execute')));

CREATE POLICY stock_transfers_write_insert ON public.stock_transfers
  FOR INSERT TO authenticated
  WITH CHECK ((SELECT private.has_branch_permission(from_branch_id, 'transfers.request'))
    OR (SELECT private.has_branch_permission(to_branch_id, 'transfers.request')));

CREATE POLICY stock_transfers_write_update ON public.stock_transfers
  FOR UPDATE TO authenticated
  USING ((SELECT private.has_branch_permission(from_branch_id, 'transfers.approve'))
    OR (SELECT private.has_branch_permission(to_branch_id, 'transfers.approve'))
    OR (SELECT private.has_branch_permission(from_branch_id, 'transfers.execute'))
    OR (SELECT private.has_branch_permission(to_branch_id, 'transfers.execute')))
  WITH CHECK ((SELECT private.has_branch_permission(from_branch_id, 'transfers.approve'))
    OR (SELECT private.has_branch_permission(to_branch_id, 'transfers.approve'))
    OR (SELECT private.has_branch_permission(from_branch_id, 'transfers.execute'))
    OR (SELECT private.has_branch_permission(to_branch_id, 'transfers.execute')));

CREATE POLICY stock_transfer_items_write_insert ON public.stock_transfer_items
  FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.stock_transfers st
      WHERE st.id = transfer_id
        AND (
          (SELECT private.has_branch_permission(st.from_branch_id, 'transfers.request'))
          OR (SELECT private.has_branch_permission(st.to_branch_id, 'transfers.request'))
        )
    )
  );

-- 3. Switch RPCs to SECURITY INVOKER with app.in_inventory_rpc local context
CREATE OR REPLACE FUNCTION public.receive_purchase_item(
  p_purchase_item_id uuid, p_receive_qty int,
  p_imei_1 text DEFAULT NULL, p_imei_2 text DEFAULT NULL, p_serial_number text DEFAULT NULL,
  p_condition_grade public.device_condition_grade DEFAULT NULL, p_battery_verified boolean DEFAULT false,
  p_battery_pct int DEFAULT NULL, p_screen_condition text DEFAULT NULL, p_body_condition text DEFAULT NULL,
  p_selling_price_paise bigint DEFAULT NULL, p_note text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql SECURITY INVOKER SET search_path = ''
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_pi public.purchase_items%ROWTYPE;
  v_po public.purchase_orders%ROWTYPE;
  v_var public.product_variants%ROWTYPE;
  v_before int; v_after int; v_unit_id uuid; v_unit_code text; v_all_received boolean;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
  SELECT * INTO v_pi FROM public.purchase_items WHERE id = p_purchase_item_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Purchase item not found'; END IF;
  SELECT * INTO v_po FROM public.purchase_orders WHERE id = v_pi.purchase_order_id FOR UPDATE;
  IF v_po.status = 'cancelled' THEN RAISE EXCEPTION 'Cannot receive a cancelled purchase order'; END IF;
  IF NOT private.has_branch_permission(v_po.branch_id, 'purchases.manage') THEN RAISE EXCEPTION 'Permission denied for branch purchase receipt'; END IF;
  SELECT * INTO v_var FROM public.product_variants WHERE id = v_pi.variant_id;
  IF p_receive_qty <= 0 OR (v_pi.received_qty + p_receive_qty) > v_pi.ordered_qty THEN RAISE EXCEPTION 'Invalid receive quantity'; END IF;

  PERFORM set_config('app.in_inventory_rpc', '1', true);

  IF v_var.is_serialized THEN
    IF p_receive_qty <> 1 OR NULLIF(trim(COALESCE(p_imei_1, '')), '') IS NULL THEN
      RAISE EXCEPTION 'Serialized devices must be received 1 unit at a time with IMEI-1';
    END IF;
    v_unit_code := 'UNT-' || upper(substring(replace(gen_random_uuid()::text, '-', '') FROM 1 FOR 8));
    INSERT INTO public.device_units (
      organization_id, branch_id, variant_id, purchase_item_id, unit_code, imei_last4,
      condition_type, condition_grade, battery_health_verified, battery_health_pct,
      screen_condition, body_condition, warranty_months, selling_price_paise, status, is_listed_online, notes
    ) VALUES (
      v_po.organization_id, v_po.branch_id, v_pi.variant_id, v_pi.id, v_unit_code, right(trim(p_imei_1), 4),
      v_var.condition_type, p_condition_grade, COALESCE(p_battery_verified, false),
      CASE WHEN COALESCE(p_battery_verified, false) THEN p_battery_pct ELSE NULL END,
      NULLIF(trim(p_screen_condition), ''), NULLIF(trim(p_body_condition), ''),
      v_var.warranty_months, p_selling_price_paise, 'in_stock', true, NULLIF(trim(p_note), '')
    ) RETURNING id INTO v_unit_id;

    INSERT INTO public.device_unit_identifiers (device_unit_id, organization_id, branch_id, imei_1, imei_2, serial_number)
    VALUES (v_unit_id, v_po.organization_id, v_po.branch_id, trim(p_imei_1), NULLIF(trim(p_imei_2), ''), NULLIF(trim(p_serial_number), ''));

    INSERT INTO public.device_unit_costs (device_unit_id, organization_id, branch_id, supplier_id, purchase_price_paise)
    VALUES (v_unit_id, v_po.organization_id, v_po.branch_id, v_po.supplier_id, v_pi.unit_cost_paise);
  END IF;

  INSERT INTO public.inventory_balances (organization_id, branch_id, variant_id, on_hand_qty)
  VALUES (v_po.organization_id, v_po.branch_id, v_pi.variant_id, 0)
  ON CONFLICT (branch_id, variant_id) DO NOTHING;

  SELECT on_hand_qty INTO v_before FROM public.inventory_balances WHERE branch_id = v_po.branch_id AND variant_id = v_pi.variant_id FOR UPDATE;
  v_after := v_before + p_receive_qty;
  UPDATE public.inventory_balances SET on_hand_qty = v_after WHERE branch_id = v_po.branch_id AND variant_id = v_pi.variant_id;

  INSERT INTO public.inventory_movements (
    organization_id, branch_id, variant_id, device_unit_id, movement_type, quantity_delta, before_qty, after_qty,
    unit_cost_paise, reference_type, reference_id, note, actor_user_id
  ) VALUES (
    v_po.organization_id, v_po.branch_id, v_pi.variant_id, v_unit_id, 'purchase_in', p_receive_qty, v_before, v_after,
    v_pi.unit_cost_paise, 'purchase_order', v_po.id::text, p_note, v_uid
  );

  UPDATE public.purchase_items SET received_qty = received_qty + p_receive_qty WHERE id = v_pi.id;
  SELECT bool_and(received_qty = ordered_qty) INTO v_all_received FROM public.purchase_items WHERE purchase_order_id = v_po.id;
  UPDATE public.purchase_orders
  SET status = CASE WHEN v_all_received THEN 'received'::public.purchase_order_status ELSE 'partially_received'::public.purchase_order_status END,
      received_at = CASE WHEN v_all_received THEN now() ELSE received_at END
  WHERE id = v_po.id;

  RETURN jsonb_build_object('unit_id', v_unit_id, 'unit_code', v_unit_code, 'after_qty', v_after);
END;
$$;

CREATE OR REPLACE FUNCTION public.adjust_branch_inventory(p_branch_id uuid, p_variant_id uuid, p_quantity_delta int, p_note text)
RETURNS jsonb
LANGUAGE plpgsql SECURITY INVOKER SET search_path = ''
AS $$
DECLARE
  v_uid uuid := auth.uid(); v_org_id uuid; v_before int; v_after int; v_reserved int;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
  IF NOT private.has_branch_permission(p_branch_id, 'inventory.adjust') THEN RAISE EXCEPTION 'Permission denied for inventory adjustment'; END IF;
  IF p_quantity_delta = 0 OR NULLIF(trim(COALESCE(p_note, '')), '') IS NULL THEN RAISE EXCEPTION 'Non-zero quantity delta and reason note are required'; END IF;
  SELECT organization_id INTO v_org_id FROM public.branches WHERE id = p_branch_id;
  IF v_org_id IS NULL THEN RAISE EXCEPTION 'Branch not found'; END IF;

  PERFORM set_config('app.in_inventory_rpc', '1', true);

  INSERT INTO public.inventory_balances (organization_id, branch_id, variant_id, on_hand_qty)
  VALUES (v_org_id, p_branch_id, p_variant_id, 0) ON CONFLICT (branch_id, variant_id) DO NOTHING;

  SELECT on_hand_qty, reserved_qty INTO v_before, v_reserved FROM public.inventory_balances WHERE branch_id = p_branch_id AND variant_id = p_variant_id FOR UPDATE;
  v_after := v_before + p_quantity_delta;
  IF v_after < v_reserved THEN RAISE EXCEPTION 'Cannot reduce on-hand stock (%) below reserved quantity (%)', v_after, v_reserved; END IF;

  UPDATE public.inventory_balances SET on_hand_qty = v_after WHERE branch_id = p_branch_id AND variant_id = p_variant_id;
  INSERT INTO public.inventory_movements (organization_id, branch_id, variant_id, movement_type, quantity_delta, before_qty, after_qty, reference_type, reference_id, note, actor_user_id)
  VALUES (v_org_id, p_branch_id, p_variant_id, 'adjustment', p_quantity_delta, v_before, v_after, 'manual_adjustment', p_branch_id::text, trim(p_note), v_uid);
  RETURN jsonb_build_object('before_qty', v_before, 'after_qty', v_after);
END;
$$;

CREATE OR REPLACE FUNCTION public.create_stock_transfer(p_from_branch_id uuid, p_to_branch_id uuid, p_variant_id uuid, p_quantity int, p_device_unit_id uuid DEFAULT NULL, p_notes text DEFAULT NULL)
RETURNS uuid
LANGUAGE plpgsql SECURITY INVOKER SET search_path = ''
AS $$
DECLARE
  v_uid uuid := auth.uid(); v_org_id uuid; v_to_org_id uuid; v_transfer_id uuid; v_code text;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
  IF NOT (private.has_branch_permission(p_from_branch_id, 'transfers.request') OR private.has_branch_permission(p_to_branch_id, 'transfers.request')) THEN
    RAISE EXCEPTION 'Permission denied to request transfer';
  END IF;
  SELECT organization_id INTO v_org_id FROM public.branches WHERE id = p_from_branch_id;
  SELECT organization_id INTO v_to_org_id FROM public.branches WHERE id = p_to_branch_id;
  IF v_org_id IS NULL OR v_org_id <> v_to_org_id THEN RAISE EXCEPTION 'Transfers must be between active branches of the same organization'; END IF;
  IF p_device_unit_id IS NOT NULL AND p_quantity <> 1 THEN RAISE EXCEPTION 'Serialized unit transfers must have quantity = 1'; END IF;
  v_code := 'TRF-' || upper(substring(replace(gen_random_uuid()::text, '-', '') FROM 1 FOR 8));
  INSERT INTO public.stock_transfers (organization_id, transfer_code, from_branch_id, to_branch_id, status, notes, requested_by)
  VALUES (v_org_id, v_code, p_from_branch_id, p_to_branch_id, 'requested', NULLIF(trim(p_notes), ''), v_uid) RETURNING id INTO v_transfer_id;
  INSERT INTO public.stock_transfer_items (transfer_id, variant_id, device_unit_id, quantity) VALUES (v_transfer_id, p_variant_id, p_device_unit_id, p_quantity);
  RETURN v_transfer_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.transition_stock_transfer(p_transfer_id uuid, p_action text)
RETURNS jsonb
LANGUAGE plpgsql SECURITY INVOKER SET search_path = ''
AS $$
DECLARE
  v_uid uuid := auth.uid(); v_st public.stock_transfers%ROWTYPE; v_item RECORD;
  v_before int; v_after int; v_reserved int;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
  SELECT * INTO v_st FROM public.stock_transfers WHERE id = p_transfer_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Transfer not found'; END IF;

  PERFORM set_config('app.in_inventory_rpc', '1', true);

  IF p_action = 'approve' THEN
    IF v_st.status <> 'requested' THEN RAISE EXCEPTION 'Transfer must be requested before approval'; END IF;
    IF NOT (private.has_branch_permission(v_st.from_branch_id, 'transfers.approve') OR private.has_branch_permission(v_st.to_branch_id, 'transfers.approve')) THEN
      RAISE EXCEPTION 'Permission denied to approve transfer';
    END IF;
    UPDATE public.stock_transfers SET status = 'approved', approved_by = v_uid, approved_at = now() WHERE id = v_st.id;
    RETURN jsonb_build_object('status', 'approved');
  ELSIF p_action = 'reject' THEN
    IF v_st.status NOT IN ('requested', 'approved') THEN RAISE EXCEPTION 'Cannot reject transfer in current state'; END IF;
    IF NOT (private.has_branch_permission(v_st.from_branch_id, 'transfers.approve') OR private.has_branch_permission(v_st.to_branch_id, 'transfers.approve')) THEN
      RAISE EXCEPTION 'Permission denied to reject transfer';
    END IF;
    UPDATE public.stock_transfers SET status = 'rejected', approved_by = v_uid WHERE id = v_st.id;
    RETURN jsonb_build_object('status', 'rejected');
  ELSIF p_action = 'dispatch' THEN
    IF v_st.status <> 'approved' THEN RAISE EXCEPTION 'Transfer must be approved before dispatch'; END IF;
    IF NOT private.has_branch_permission(v_st.from_branch_id, 'transfers.execute') THEN RAISE EXCEPTION 'Permission denied to dispatch from source branch'; END IF;
    FOR v_item IN SELECT * FROM public.stock_transfer_items WHERE transfer_id = v_st.id LOOP
      IF v_item.device_unit_id IS NOT NULL THEN
        UPDATE public.device_units SET status = 'in_transfer' WHERE id = v_item.device_unit_id AND branch_id = v_st.from_branch_id AND status = 'in_stock';
        IF NOT FOUND THEN RAISE EXCEPTION 'Serialized device unit is unavailable at source branch'; END IF;
      END IF;
      SELECT on_hand_qty, reserved_qty INTO v_before, v_reserved FROM public.inventory_balances WHERE branch_id = v_st.from_branch_id AND variant_id = v_item.variant_id FOR UPDATE;
      IF v_before IS NULL OR (v_before - v_reserved) < v_item.quantity THEN RAISE EXCEPTION 'Insufficient available stock at source branch'; END IF;
      v_after := v_before - v_item.quantity;
      UPDATE public.inventory_balances SET on_hand_qty = v_after WHERE branch_id = v_st.from_branch_id AND variant_id = v_item.variant_id;
      INSERT INTO public.inventory_movements (organization_id, branch_id, variant_id, device_unit_id, movement_type, quantity_delta, before_qty, after_qty, reference_type, reference_id, note, actor_user_id)
      VALUES (v_st.organization_id, v_st.from_branch_id, v_item.variant_id, v_item.device_unit_id, 'transfer_out', -v_item.quantity, v_before, v_after, 'stock_transfer', v_st.id::text, v_st.transfer_code, v_uid);
    END LOOP;
    UPDATE public.stock_transfers SET status = 'in_transit', dispatched_by = v_uid, dispatched_at = now() WHERE id = v_st.id;
    RETURN jsonb_build_object('status', 'in_transit');
  ELSIF p_action = 'receive' THEN
    IF v_st.status <> 'in_transit' THEN RAISE EXCEPTION 'Transfer must be in transit before receipt'; END IF;
    IF NOT private.has_branch_permission(v_st.to_branch_id, 'transfers.execute') THEN RAISE EXCEPTION 'Permission denied to receive at destination branch'; END IF;
    FOR v_item IN SELECT * FROM public.stock_transfer_items WHERE transfer_id = v_st.id LOOP
      IF v_item.device_unit_id IS NOT NULL THEN
        UPDATE public.device_units SET branch_id = v_st.to_branch_id, status = 'in_stock' WHERE id = v_item.device_unit_id AND status = 'in_transfer';
        IF NOT FOUND THEN RAISE EXCEPTION 'In-transit device unit not found'; END IF;
        UPDATE public.device_unit_identifiers SET branch_id = v_st.to_branch_id WHERE device_unit_id = v_item.device_unit_id;
        UPDATE public.device_unit_costs SET branch_id = v_st.to_branch_id WHERE device_unit_id = v_item.device_unit_id;
      END IF;
      INSERT INTO public.inventory_balances (organization_id, branch_id, variant_id, on_hand_qty) VALUES (v_st.organization_id, v_st.to_branch_id, v_item.variant_id, 0) ON CONFLICT (branch_id, variant_id) DO NOTHING;
      SELECT on_hand_qty INTO v_before FROM public.inventory_balances WHERE branch_id = v_st.to_branch_id AND variant_id = v_item.variant_id FOR UPDATE;
      v_after := v_before + v_item.quantity;
      UPDATE public.inventory_balances SET on_hand_qty = v_after WHERE branch_id = v_st.to_branch_id AND variant_id = v_item.variant_id;
      INSERT INTO public.inventory_movements (organization_id, branch_id, variant_id, device_unit_id, movement_type, quantity_delta, before_qty, after_qty, reference_type, reference_id, note, actor_user_id)
      VALUES (v_st.organization_id, v_st.to_branch_id, v_item.variant_id, v_item.device_unit_id, 'transfer_in', v_item.quantity, v_before, v_after, 'stock_transfer', v_st.id::text, v_st.transfer_code, v_uid);
    END LOOP;
    UPDATE public.stock_transfers SET status = 'received', received_by = v_uid, received_at = now() WHERE id = v_st.id;
    RETURN jsonb_build_object('status', 'received');
  END IF;
  RAISE EXCEPTION 'Unknown transfer action %', p_action;
END;
$$;

-- ============================================================================
-- Stage 6 Follow-up: Atomic Spare Part Creation & Stock-In RPC
-- ============================================================================

CREATE OR REPLACE FUNCTION public.upsert_branch_spare_part(
  p_branch_id uuid,
  p_part_sku text,
  p_name text,
  p_compatible_models text,
  p_qty_delta int,
  p_low_stock_threshold int,
  p_unit_selling_paise bigint,
  p_unit_cost_paise bigint DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_org_id uuid;
  v_part public.spare_parts%ROWTYPE;
  v_part_id uuid;
  v_before int := 0;
  v_after int := 0;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
  IF NOT (
    private.has_branch_permission(p_branch_id, 'inventory.adjust')
    OR private.has_branch_permission(p_branch_id, 'purchases.manage')
  ) THEN
    RAISE EXCEPTION 'Missing permission to manage spare parts inventory';
  END IF;

  SELECT organization_id INTO v_org_id FROM public.branches WHERE id = p_branch_id;
  IF v_org_id IS NULL THEN RAISE EXCEPTION 'Branch not found'; END IF;

  PERFORM set_config('app.in_repair_rpc', '1', true);

  SELECT * INTO v_part
  FROM public.spare_parts
  WHERE branch_id = p_branch_id AND part_sku = upper(trim(p_part_sku))
  FOR UPDATE;

  IF NOT FOUND THEN
    IF p_qty_delta < 0 THEN RAISE EXCEPTION 'Initial spare part quantity cannot be negative'; END IF;
    v_before := 0;
    v_after := p_qty_delta;

    INSERT INTO public.spare_parts (
      organization_id, branch_id, part_sku, name, compatible_models,
      on_hand_qty, low_stock_threshold, unit_selling_paise
    ) VALUES (
      v_org_id, p_branch_id, upper(trim(p_part_sku)), trim(p_name),
      NULLIF(trim(COALESCE(p_compatible_models, '')), ''),
      v_after, p_low_stock_threshold, p_unit_selling_paise
    )
    RETURNING id INTO v_part_id;
  ELSE
    v_part_id := v_part.id;
    v_before := v_part.on_hand_qty;
    v_after := v_before + p_qty_delta;
    IF v_after < v_part.reserved_qty THEN
      RAISE EXCEPTION 'Resulting stock cannot be below reserved part quantity';
    END IF;

    UPDATE public.spare_parts
    SET name = trim(p_name),
        compatible_models = COALESCE(NULLIF(trim(COALESCE(p_compatible_models, '')), ''), compatible_models),
        on_hand_qty = v_after,
        low_stock_threshold = p_low_stock_threshold,
        unit_selling_paise = p_unit_selling_paise
    WHERE id = v_part_id;
  END IF;

  IF p_unit_cost_paise IS NOT NULL AND p_unit_cost_paise >= 0 THEN
    INSERT INTO public.spare_part_costs (spare_part_id, organization_id, branch_id, unit_cost_paise)
    VALUES (v_part_id, v_org_id, p_branch_id, p_unit_cost_paise)
    ON CONFLICT (spare_part_id) DO UPDATE SET unit_cost_paise = EXCLUDED.unit_cost_paise;
  END IF;

  IF p_qty_delta <> 0 THEN
    INSERT INTO public.part_movements (
      organization_id, branch_id, spare_part_id, movement_type,
      quantity_delta, before_qty, after_qty, reference_id, note, actor_user_id
    ) VALUES (
      v_org_id, p_branch_id, v_part_id,
      CASE WHEN v_before = 0 THEN 'stock_in'::public.part_movement_type ELSE 'adjustment'::public.part_movement_type END,
      p_qty_delta, v_before, v_after, v_part_id::text, 'Branch spare part stock update', v_uid
    );
  END IF;

  RETURN jsonb_build_object('spare_part_id', v_part_id, 'after_qty', v_after);
END;
$$;

REVOKE ALL ON FUNCTION public.upsert_branch_spare_part(uuid, text, text, text, int, int, bigint, bigint) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.upsert_branch_spare_part(uuid, text, text, text, int, int, bigint, bigint) TO authenticated;

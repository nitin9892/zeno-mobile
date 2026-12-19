-- ============================================================================
-- Stage 5 Follow-up: Fix payment_status literal ('captured') in transition_order_status
-- ============================================================================

CREATE OR REPLACE FUNCTION public.transition_order_status(
  p_order_id uuid,
  p_next_status public.order_status,
  p_courier_name text DEFAULT NULL,
  p_tracking_awb text DEFAULT NULL,
  p_collect_payment_method public.payment_method DEFAULT NULL,
  p_payment_ref text DEFAULT NULL,
  p_note text DEFAULT NULL,
  p_invoice_prefix text DEFAULT 'INV',
  p_warranty_prefix text DEFAULT 'WRN'
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_order public.orders%ROWTYPE;
  v_item RECORD;
  v_on_hand int;
  v_reserved int;
  v_avail int;
  v_sale_id uuid;
  v_sale_item_id uuid;
  v_invoice_number text;
  v_warranty_num text;
  v_unit_code text;
  v_imei_last4 text;
  v_clean_inv_prefix text;
  v_clean_wrn_prefix text;
  v_finalize_stock boolean := false;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;

  SELECT * INTO v_order FROM public.orders WHERE id = p_order_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Order not found'; END IF;

  IF NOT private.has_branch_permission(v_order.branch_id, 'orders.manage') THEN
    RAISE EXCEPTION 'Missing orders.manage permission for order branch';
  END IF;

  IF NOT (
    (v_order.status = 'pending_payment' AND p_next_status IN ('confirmed', 'packing', 'cancelled'))
    OR (v_order.status = 'confirmed' AND p_next_status IN ('packing', 'cancelled') AND v_order.fulfillment_type = 'delivery')
    OR (v_order.status = 'confirmed' AND p_next_status IN ('packing', 'ready_for_pickup', 'cancelled') AND v_order.fulfillment_type = 'pickup')
    OR (v_order.status = 'packing' AND p_next_status IN ('shipped', 'cancelled') AND v_order.fulfillment_type = 'delivery')
    OR (v_order.status = 'packing' AND p_next_status IN ('ready_for_pickup', 'cancelled') AND v_order.fulfillment_type = 'pickup')
    OR (v_order.status = 'ready_for_pickup' AND p_next_status IN ('delivered', 'cancelled') AND v_order.fulfillment_type = 'pickup')
    OR (v_order.status = 'shipped' AND p_next_status = 'delivered' AND v_order.fulfillment_type = 'delivery')
  ) THEN
    RAISE EXCEPTION 'Invalid order transition from % to % (%)', v_order.status, p_next_status, v_order.fulfillment_type;
  END IF;

  PERFORM set_config('app.in_inventory_rpc', '1', true);
  PERFORM set_config('app.in_commerce_rpc', '1', true);

  IF p_next_status = 'cancelled' THEN
    IF v_order.stock_finalized THEN
      RAISE EXCEPTION 'Cannot cancel an order whose stock has already been dispatched';
    END IF;
    FOR v_item IN SELECT * FROM public.order_items WHERE order_id = v_order.id ORDER BY variant_id LOOP
      SELECT on_hand_qty, reserved_qty INTO v_on_hand, v_reserved
      FROM public.inventory_balances
      WHERE branch_id = v_order.branch_id AND variant_id = v_item.variant_id
      FOR UPDATE;

      v_avail := COALESCE(v_on_hand, 0) - COALESCE(v_reserved, 0);
      UPDATE public.inventory_balances
      SET reserved_qty = GREATEST(0, reserved_qty - v_item.quantity)
      WHERE branch_id = v_order.branch_id AND variant_id = v_item.variant_id;

      IF v_item.device_unit_id IS NOT NULL THEN
        UPDATE public.device_units SET status = 'in_stock'
        WHERE id = v_item.device_unit_id AND status = 'reserved';
      END IF;

      INSERT INTO public.inventory_movements (
        organization_id, branch_id, variant_id, device_unit_id,
        movement_type, quantity_delta, before_qty, after_qty,
        reference_type, reference_id, note, actor_user_id
      ) VALUES (
        v_order.organization_id, v_order.branch_id, v_item.variant_id, v_item.device_unit_id,
        'order_release', v_item.quantity, v_avail, v_avail + v_item.quantity,
        'order', v_order.id::text, COALESCE(p_note, 'Cancelled ' || v_order.order_number), v_uid
      );
    END LOOP;

    UPDATE public.orders
    SET status = 'cancelled', cancelled_at = now(), notes = COALESCE(NULLIF(trim(p_note), ''), notes)
    WHERE id = v_order.id;

    RETURN jsonb_build_object('order_id', v_order.id, 'status', 'cancelled');
  END IF;

  v_finalize_stock := (NOT v_order.stock_finalized) AND p_next_status IN ('shipped', 'delivered');

  IF v_finalize_stock THEN
    FOR v_item IN SELECT * FROM public.order_items WHERE order_id = v_order.id ORDER BY variant_id LOOP
      SELECT on_hand_qty, reserved_qty INTO v_on_hand, v_reserved
      FROM public.inventory_balances
      WHERE branch_id = v_order.branch_id AND variant_id = v_item.variant_id
      FOR UPDATE;

      IF v_on_hand IS NULL OR v_on_hand < v_item.quantity OR v_reserved < v_item.quantity THEN
        RAISE EXCEPTION 'Inventory reservation mismatch while finalizing %', v_item.sku_snapshot;
      END IF;

      UPDATE public.inventory_balances
      SET on_hand_qty = v_on_hand - v_item.quantity,
          reserved_qty = v_reserved - v_item.quantity
      WHERE branch_id = v_order.branch_id AND variant_id = v_item.variant_id;

      IF v_item.device_unit_id IS NOT NULL THEN
        UPDATE public.device_units SET status = 'sold'
        WHERE id = v_item.device_unit_id AND status IN ('reserved', 'in_stock');
      END IF;

      INSERT INTO public.inventory_movements (
        organization_id, branch_id, variant_id, device_unit_id,
        movement_type, quantity_delta, before_qty, after_qty,
        reference_type, reference_id, note, actor_user_id
      ) VALUES (
        v_order.organization_id, v_order.branch_id, v_item.variant_id, v_item.device_unit_id,
        'sale_out', -v_item.quantity, v_on_hand, v_on_hand - v_item.quantity,
        'order', v_order.id::text, 'Dispatched ' || v_order.order_number, v_uid
      );
    END LOOP;
  END IF;

  IF p_next_status = 'delivered' THEN
    IF p_collect_payment_method IS NOT NULL AND v_order.payment_status <> 'captured' THEN
      INSERT INTO public.payments (
        organization_id, branch_id, customer_id, order_id,
        method, status, amount_paise, provider, provider_ref, recorded_by
      ) VALUES (
        v_order.organization_id, v_order.branch_id, v_order.customer_id, v_order.id,
        p_collect_payment_method, 'captured', v_order.total_paise, 'manual',
        NULLIF(trim(COALESCE(p_payment_ref, '')), ''), v_uid
      );
      UPDATE public.orders SET payment_status = 'captured' WHERE id = v_order.id;
    END IF;

    SELECT id INTO v_sale_id FROM public.sales WHERE order_id = v_order.id;
    IF v_sale_id IS NULL THEN
      v_clean_inv_prefix := COALESCE(NULLIF(upper(regexp_replace(COALESCE(p_invoice_prefix, 'INV'), '[^A-Z0-9]', '', 'g')), ''), 'INV');
      v_clean_wrn_prefix := COALESCE(NULLIF(upper(regexp_replace(COALESCE(p_warranty_prefix, 'WRN'), '[^A-Z0-9]', '', 'g')), ''), 'WRN');
      v_invoice_number := v_clean_inv_prefix || '-' || to_char(now(), 'YYMMDD') || '-' || upper(substring(replace(gen_random_uuid()::text, '-', '') FROM 1 FOR 5));

      INSERT INTO public.sales (
        organization_id, branch_id, customer_id, order_id, invoice_number,
        cashier_user_id, status, subtotal_paise, discount_paise, tax_paise, total_paise, notes
      ) VALUES (
        v_order.organization_id, v_order.branch_id, v_order.customer_id, v_order.id, v_invoice_number,
        v_uid, 'completed', v_order.subtotal_paise, v_order.discount_paise, v_order.tax_paise, v_order.total_paise,
        'Generated from order ' || v_order.order_number
      )
      RETURNING id INTO v_sale_id;

      FOR v_item IN SELECT * FROM public.order_items WHERE order_id = v_order.id LOOP
        v_unit_code := NULL;
        v_imei_last4 := NULL;
        IF v_item.device_unit_id IS NOT NULL THEN
          SELECT unit_code, imei_last4 INTO v_unit_code, v_imei_last4
          FROM public.device_units WHERE id = v_item.device_unit_id;
        END IF;

        INSERT INTO public.sale_items (
          organization_id, sale_id, variant_id, device_unit_id,
          title_snapshot, sku_snapshot, unit_code_snapshot, imei_last4_snapshot,
          quantity, unit_price_paise, taxable_paise, gst_paise, gst_rate_bps,
          line_total_paise, warranty_months
        ) VALUES (
          v_order.organization_id, v_sale_id, v_item.variant_id, v_item.device_unit_id,
          v_item.title_snapshot, v_item.sku_snapshot, v_unit_code, v_imei_last4,
          v_item.quantity, v_item.unit_price_paise, v_item.taxable_paise, v_item.gst_paise, v_item.gst_rate_bps,
          v_item.line_total_paise, v_item.warranty_months
        )
        RETURNING id INTO v_sale_item_id;

        IF v_item.warranty_months > 0 THEN
          v_warranty_num := v_clean_wrn_prefix || '-' || upper(substring(replace(gen_random_uuid()::text, '-', '') FROM 1 FOR 8));
          INSERT INTO public.warranties (
            organization_id, branch_id, customer_id, warranty_number,
            source_type, sale_item_id, order_item_id, device_unit_id, variant_id,
            device_label, imei_last4, coverage_type,
            duration_months, starts_at, ends_at, terms_summary
          ) VALUES (
            v_order.organization_id, v_order.branch_id, v_order.customer_id, v_warranty_num,
            'order', v_sale_item_id, v_item.id, v_item.device_unit_id, v_item.variant_id,
            v_item.title_snapshot, v_imei_last4, 'retail_order',
            v_item.warranty_months, now(), now() + make_interval(months => v_item.warranty_months),
            v_item.warranty_months || '-month warranty covering hardware defects per store warranty terms.'
          );
        END IF;
      END LOOP;
    END IF;
  END IF;

  UPDATE public.orders
  SET status = p_next_status,
      stock_finalized = CASE WHEN v_finalize_stock THEN true ELSE stock_finalized END,
      courier_name = COALESCE(NULLIF(trim(COALESCE(p_courier_name, '')), ''), courier_name),
      tracking_awb = COALESCE(NULLIF(trim(COALESCE(p_tracking_awb, '')), ''), tracking_awb),
      fulfilled_at = CASE WHEN p_next_status = 'delivered' THEN now() ELSE fulfilled_at END,
      notes = COALESCE(NULLIF(trim(COALESCE(p_note, '')), ''), notes)
  WHERE id = v_order.id;

  RETURN jsonb_build_object('order_id', v_order.id, 'status', p_next_status, 'sale_id', v_sale_id);
END;
$$;

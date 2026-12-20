-- ============================================================================
-- Stage 13 (Canonical): Manual UPI/Bank Transfer Directory, Checkout UTR &
-- Owner Payment Verification Workflow
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.storefront_payment_directory (
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  provider text NOT NULL,
  display_name text NOT NULL,
  is_enabled boolean NOT NULL DEFAULT false,
  is_default boolean NOT NULL DEFAULT false,
  mode text NOT NULL DEFAULT 'sandbox',
  public_details jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (organization_id, provider)
);

ALTER TABLE public.storefront_payment_directory ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.storefront_payment_directory FORCE ROW LEVEL SECURITY;

REVOKE ALL ON public.storefront_payment_directory FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.storefront_payment_directory TO anon, authenticated;

CREATE POLICY storefront_payment_dir_anon_select ON public.storefront_payment_directory
  FOR SELECT TO anon USING (true);

CREATE POLICY storefront_payment_dir_auth_select ON public.storefront_payment_directory
  FOR SELECT TO authenticated USING (true);

CREATE OR REPLACE FUNCTION private.sync_payment_directory()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_safe jsonb;
BEGIN
  IF TG_OP = 'DELETE' THEN
    IF OLD.category = 'payment_gateway' THEN
      DELETE FROM public.storefront_payment_directory
      WHERE organization_id = OLD.organization_id AND provider = OLD.provider;
    END IF;
    RETURN OLD;
  END IF;

  IF NEW.category = 'payment_gateway' THEN
    v_safe := jsonb_strip_nulls(jsonb_build_object(
      'upiId', NULLIF(trim(COALESCE(NEW.public_config->>'upiId', '')), ''),
      'payeeName', NULLIF(trim(COALESCE(NEW.public_config->>'payeeName', '')), ''),
      'bankName', NULLIF(trim(COALESCE(NEW.public_config->>'bankName', '')), ''),
      'accountNumberPublic', NULLIF(trim(COALESCE(NEW.public_config->>'accountNumberPublic', '')), ''),
      'ifscCode', NULLIF(trim(COALESCE(NEW.public_config->>'ifscCode', '')), ''),
      'instructions', NULLIF(trim(COALESCE(NEW.public_config->>'instructions', '')), ''),
      'requireUtrNumber', COALESCE((NEW.public_config->>'requireUtrNumber')::boolean, true),
      'codMaxOrderRupees', COALESCE((NEW.public_config->>'codMaxOrderRupees')::int, 25000),
      'acceptUpi', COALESCE((NEW.public_config->>'acceptUpi')::boolean, true),
      'acceptCards', COALESCE((NEW.public_config->>'acceptCards')::boolean, true),
      'acceptNetbanking', COALESCE((NEW.public_config->>'acceptNetbanking')::boolean, true)
    ));

    INSERT INTO public.storefront_payment_directory (
      organization_id, provider, display_name, is_enabled, is_default,
      mode, public_details, updated_at
    ) VALUES (
      NEW.organization_id,
      NEW.provider,
      NEW.display_name,
      NEW.is_enabled,
      NEW.is_default,
      NEW.mode,
      v_safe,
      now()
    )
    ON CONFLICT (organization_id, provider) DO UPDATE SET
      display_name = EXCLUDED.display_name,
      is_enabled = EXCLUDED.is_enabled,
      is_default = EXCLUDED.is_default,
      mode = EXCLUDED.mode,
      public_details = EXCLUDED.public_details,
      updated_at = now();
  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION private.sync_payment_directory() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_sync_payment_directory ON public.organization_integrations;
CREATE TRIGGER trg_sync_payment_directory
  AFTER INSERT OR UPDATE OR DELETE ON public.organization_integrations
  FOR EACH ROW EXECUTE FUNCTION private.sync_payment_directory();

INSERT INTO public.storefront_payment_directory (
  organization_id, provider, display_name, is_enabled, is_default, mode, public_details, updated_at
)
SELECT
  organization_id,
  provider,
  display_name,
  is_enabled,
  is_default,
  mode,
  jsonb_strip_nulls(jsonb_build_object(
    'upiId', NULLIF(trim(COALESCE(public_config->>'upiId', '')), ''),
    'payeeName', NULLIF(trim(COALESCE(public_config->>'payeeName', '')), ''),
    'bankName', NULLIF(trim(COALESCE(public_config->>'bankName', '')), ''),
    'accountNumberPublic', NULLIF(trim(COALESCE(public_config->>'accountNumberPublic', '')), ''),
    'ifscCode', NULLIF(trim(COALESCE(public_config->>'ifscCode', '')), ''),
    'instructions', NULLIF(trim(COALESCE(public_config->>'instructions', '')), ''),
    'requireUtrNumber', COALESCE((public_config->>'requireUtrNumber')::boolean, true),
    'codMaxOrderRupees', COALESCE((public_config->>'codMaxOrderRupees')::int, 25000),
    'acceptUpi', COALESCE((public_config->>'acceptUpi')::boolean, true),
    'acceptCards', COALESCE((public_config->>'acceptCards')::boolean, true),
    'acceptNetbanking', COALESCE((public_config->>'acceptNetbanking')::boolean, true)
  )),
  updated_at
FROM public.organization_integrations
WHERE category = 'payment_gateway'
ON CONFLICT (organization_id, provider) DO NOTHING;

-- Replace place_online_order_service cleanly to accept optional customer manual UTR/Ref
DROP FUNCTION IF EXISTS public.place_online_order_service(
  uuid, public.order_fulfillment_type, public.payment_method, text, text, text, uuid, jsonb, jsonb, text, text, text
);

CREATE OR REPLACE FUNCTION public.place_online_order_service(
  p_branch_id uuid,
  p_fulfillment_type public.order_fulfillment_type,
  p_payment_method public.payment_method,
  p_customer_name text,
  p_customer_phone text,
  p_customer_email text,
  p_profile_id uuid,
  p_shipping_address jsonb,
  p_items jsonb,
  p_tracking_token_hash text,
  p_notes text DEFAULT NULL::text,
  p_order_prefix text DEFAULT 'ORD'::text,
  p_payment_ref text DEFAULT NULL::text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path TO ''
AS $function$
DECLARE
  v_branch public.branches%ROWTYPE;
  v_digits text;
  v_phone text;
  v_customer_id uuid;
  v_order_id uuid;
  v_order_number text;
  v_item RECORD;
  v_var RECORD;
  v_prod_name text;
  v_unit public.device_units%ROWTYPE;
  v_unit_warranty int;
  v_base_price bigint;
  v_unit_price bigint;
  v_deal_item_id uuid;
  v_purchase_price bigint;
  v_before_on_hand int;
  v_before_reserved int;
  v_avail_before int;
  v_gst RECORD;
  v_deal_res RECORD;
  v_subtotal bigint := 0;
  v_discount bigint := 0;
  v_tax bigint := 0;
  v_shipping bigint := 0;
  v_total bigint := 0;
  v_item_count int := 0;
  v_title text;
  v_clean_prefix text;
  v_clean_ref text;
BEGIN
  IF current_user NOT IN ('service_role', 'postgres') THEN
    RAISE EXCEPTION 'Unauthorized RPC caller';
  END IF;

  SELECT * INTO v_branch FROM public.branches WHERE id = p_branch_id;
  IF NOT FOUND OR NOT v_branch.is_active OR v_branch.is_warehouse THEN
    RAISE EXCEPTION 'Selected fulfillment branch is unavailable';
  END IF;
  IF p_fulfillment_type = 'pickup' AND NOT v_branch.supports_pickup THEN
    RAISE EXCEPTION 'Selected branch does not offer store pickup';
  END IF;
  IF p_fulfillment_type = 'delivery' AND NOT v_branch.supports_pan_india_shipping THEN
    RAISE EXCEPTION 'Selected branch does not dispatch Pan-India delivery';
  END IF;
  IF p_fulfillment_type = 'delivery' AND (p_shipping_address IS NULL OR jsonb_typeof(p_shipping_address) <> 'object') THEN
    RAISE EXCEPTION 'Shipping address is required for delivery orders';
  END IF;

  v_digits := right(regexp_replace(COALESCE(p_customer_phone, ''), '\D', '', 'g'), 10);
  IF v_digits !~ '^[6-9][0-9]{9}$' THEN
    RAISE EXCEPTION 'Valid 10-digit Indian mobile number required';
  END IF;
  v_phone := '+91' || v_digits;

  v_clean_ref := NULLIF(upper(regexp_replace(trim(COALESCE(p_payment_ref, '')), '\s+', '', 'g')), '');
  IF v_clean_ref IS NOT NULL AND (char_length(v_clean_ref) < 6 OR char_length(v_clean_ref) > 50) THEN
    RAISE EXCEPTION 'UTR / Transaction Reference number must be between 6 and 50 characters';
  END IF;

  IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'Cart cannot be empty';
  END IF;

  PERFORM set_config('app.in_inventory_rpc', '1', true);
  PERFORM set_config('app.in_commerce_rpc', '1', true);
  PERFORM set_config('app.in_deals_rpc', '1', true);

  INSERT INTO public.customers (
    organization_id, profile_id, primary_branch_id, full_name, phone, email
  ) VALUES (
    v_branch.organization_id, p_profile_id, v_branch.id,
    trim(p_customer_name), v_phone, NULLIF(trim(COALESCE(p_customer_email, '')), '')
  )
  ON CONFLICT (organization_id, phone) DO UPDATE
    SET full_name = EXCLUDED.full_name,
        email = COALESCE(EXCLUDED.email, public.customers.email),
        profile_id = COALESCE(public.customers.profile_id, EXCLUDED.profile_id)
  RETURNING id INTO v_customer_id;

  IF p_fulfillment_type = 'delivery' THEN
    INSERT INTO public.addresses (
      organization_id, customer_id, label, recipient_name, phone,
      line1, line2, city, state, postal_code, is_default
    ) VALUES (
      v_branch.organization_id, v_customer_id, 'Delivery',
      trim(p_shipping_address->>'recipientName'),
      '+91' || right(regexp_replace(COALESCE(p_shipping_address->>'phone', v_digits), '\D', '', 'g'), 10),
      trim(p_shipping_address->>'line1'),
      NULLIF(trim(COALESCE(p_shipping_address->>'line2', '')), ''),
      trim(p_shipping_address->>'city'),
      trim(p_shipping_address->>'state'),
      trim(p_shipping_address->>'postalCode'),
      false
    );
  END IF;

  v_clean_prefix := COALESCE(NULLIF(upper(regexp_replace(COALESCE(p_order_prefix, 'ORD'), '[^A-Z0-9]', '', 'g')), ''), 'ORD');
  v_order_number := v_clean_prefix || '-' || to_char(now(), 'YYMMDD') || '-' || upper(substring(replace(gen_random_uuid()::text, '-', '') FROM 1 FOR 5));

  INSERT INTO public.orders (
    organization_id, branch_id, customer_id, order_number, fulfillment_type,
    status, payment_status, payment_method, shipping_address,
    subtotal_paise, discount_paise, tax_paise, shipping_paise, total_paise,
    tracking_token_hash, notes
  ) VALUES (
    v_branch.organization_id, v_branch.id, v_customer_id, v_order_number, p_fulfillment_type,
    'confirmed', 'pending', p_payment_method,
    CASE WHEN p_fulfillment_type = 'delivery' THEN p_shipping_address ELSE NULL END,
    0, 0, 0, 0, 0, p_tracking_token_hash, NULLIF(trim(COALESCE(p_notes, '')), '')
  )
  RETURNING id INTO v_order_id;

  FOR v_item IN
    SELECT
      (x->>'variant_id')::uuid AS variant_id,
      NULLIF(x->>'device_unit_id', '')::uuid AS device_unit_id,
      NULLIF(x->>'deal_id', '')::uuid AS deal_id,
      (x->>'quantity')::int AS quantity
    FROM jsonb_array_elements(p_items) AS x
    ORDER BY 1, 2 NULLS FIRST
  LOOP
    IF v_item.quantity IS NULL OR v_item.quantity <= 0 OR v_item.quantity > 20 THEN
      RAISE EXCEPTION 'Invalid line quantity';
    END IF;

    SELECT pv.*, p.name AS product_name INTO v_var
    FROM public.product_variants pv
    JOIN public.products p ON p.id = pv.product_id
    WHERE pv.id = v_item.variant_id AND pv.is_active = true AND p.is_active = true;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Product variant is unavailable';
    END IF;

    v_prod_name := v_var.product_name;
    v_purchase_price := NULL;
    v_unit_warranty := NULL;

    IF v_item.device_unit_id IS NOT NULL THEN
      IF v_item.quantity <> 1 THEN
        RAISE EXCEPTION 'Specific serialized device unit must have quantity = 1';
      END IF;
      SELECT * INTO v_unit
      FROM public.device_units
      WHERE id = v_item.device_unit_id
        AND branch_id = v_branch.id
        AND variant_id = v_item.variant_id
      FOR UPDATE;

      IF NOT FOUND OR v_unit.status <> 'in_stock' OR NOT v_unit.is_listed_online THEN
        RAISE EXCEPTION 'Requested physical device unit is no longer available at this branch';
      END IF;

      UPDATE public.device_units SET status = 'reserved' WHERE id = v_unit.id;
      v_base_price := COALESCE(v_unit.selling_price_paise, v_var.selling_price_paise);
      v_unit_warranty := v_unit.warranty_months;

      SELECT purchase_price_paise INTO v_purchase_price
      FROM public.device_unit_costs WHERE device_unit_id = v_unit.id;
    ELSE
      v_base_price := v_var.selling_price_paise;
    END IF;

    SELECT on_hand_qty, reserved_qty INTO v_before_on_hand, v_before_reserved
    FROM public.inventory_balances
    WHERE branch_id = v_branch.id AND variant_id = v_item.variant_id
    FOR UPDATE;

    v_avail_before := COALESCE(v_before_on_hand, 0) - COALESCE(v_before_reserved, 0);
    IF v_avail_before < v_item.quantity THEN
      RAISE EXCEPTION 'Insufficient stock at % for % (%)', v_branch.name, v_prod_name, v_var.title;
    END IF;

    UPDATE public.inventory_balances
    SET reserved_qty = reserved_qty + v_item.quantity
    WHERE branch_id = v_branch.id AND variant_id = v_item.variant_id;

    INSERT INTO public.inventory_movements (
      organization_id, branch_id, variant_id, device_unit_id,
      movement_type, quantity_delta, before_qty, after_qty,
      reference_type, reference_id, note, actor_user_id
    ) VALUES (
      v_branch.organization_id, v_branch.id, v_item.variant_id, v_item.device_unit_id,
      'order_reserve', -v_item.quantity, v_avail_before, v_avail_before - v_item.quantity,
      'order', v_order_id::text, v_order_number, p_profile_id
    );

    SELECT * INTO v_deal_res FROM private.apply_daily_deal_for_line(
      v_branch.organization_id, v_branch.id, v_item.variant_id, v_customer_id,
      v_item.quantity, v_base_price, v_item.deal_id, false, v_order_id, NULL
    );

    v_unit_price := v_deal_res.unit_price_paise;
    v_deal_item_id := v_deal_res.deal_item_id;
    IF v_unit_price < v_base_price THEN
      v_discount := v_discount + ((v_base_price - v_unit_price) * v_item.quantity);
    END IF;

    SELECT * INTO v_gst FROM private.compute_gst_line(
      v_unit_price, v_item.quantity, v_var.gst_rate_bps, v_var.is_margin_scheme, v_purchase_price
    );

    v_title := v_prod_name || ' · ' || v_var.title;

    INSERT INTO public.order_items (
      organization_id, order_id, variant_id, device_unit_id, deal_item_id,
      title_snapshot, sku_snapshot, quantity,
      unit_price_paise, taxable_paise, gst_paise, gst_rate_bps,
      line_total_paise, warranty_months
    ) VALUES (
      v_branch.organization_id, v_order_id, v_item.variant_id, v_item.device_unit_id, v_deal_item_id,
      v_title, v_var.sku, v_item.quantity,
      v_unit_price, v_gst.taxable_paise, v_gst.gst_paise, v_var.gst_rate_bps,
      v_gst.line_total_paise, COALESCE(v_unit_warranty, v_var.warranty_months)
    );

    v_subtotal := v_subtotal + v_gst.line_total_paise;
    v_tax := v_tax + v_gst.gst_paise;
    v_item_count := v_item_count + 1;
  END LOOP;

  IF p_fulfillment_type = 'delivery' AND v_subtotal < 500000 THEN
    v_shipping := 19900;
  ELSE
    v_shipping := 0;
  END IF;

  v_total := v_subtotal + v_shipping;

  UPDATE public.orders
  SET subtotal_paise = v_subtotal,
      discount_paise = v_discount,
      tax_paise = v_tax,
      shipping_paise = v_shipping,
      total_paise = v_total
  WHERE id = v_order_id;

  -- Record pending payment verification entry if customer supplied manual UTR / Transaction ref
  IF v_clean_ref IS NOT NULL AND v_total > 0 THEN
    INSERT INTO public.payments (
      organization_id, branch_id, customer_id, order_id,
      method, status, amount_paise, provider, provider_ref, recorded_by, notes
    ) VALUES (
      v_branch.organization_id,
      v_branch.id,
      v_customer_id,
      v_order_id,
      p_payment_method,
      'pending',
      v_total,
      'manual_utr',
      v_clean_ref,
      p_profile_id,
      'Customer submitted manual UTR / transaction reference at checkout (awaiting verification)'
    );
  END IF;

  IF p_profile_id IS NOT NULL THEN
    UPDATE public.carts
    SET status = 'converted'
    WHERE organization_id = v_branch.organization_id
      AND profile_id = p_profile_id
      AND status = 'active';
  END IF;

  PERFORM set_config('app.in_inventory_rpc', '', true);
  PERFORM set_config('app.in_commerce_rpc', '', true);
  PERFORM set_config('app.in_deals_rpc', '', true);

  RETURN jsonb_build_object(
    'order_id', v_order_id,
    'order_number', v_order_number,
    'subtotal_paise', v_subtotal,
    'discount_paise', v_discount,
    'tax_paise', v_tax,
    'shipping_paise', v_shipping,
    'total_paise', v_total,
    'item_count', v_item_count,
    'branch_name', v_branch.name,
    'branch_city', v_branch.city,
    'payment_ref', v_clean_ref
  );
EXCEPTION WHEN OTHERS THEN
  PERFORM set_config('app.in_inventory_rpc', '', true);
  PERFORM set_config('app.in_commerce_rpc', '', true);
  PERFORM set_config('app.in_deals_rpc', '', true);
  RAISE;
END;
$function$;

REVOKE ALL ON FUNCTION public.place_online_order_service(
  uuid, public.order_fulfillment_type, public.payment_method, text, text, text, uuid, jsonb, jsonb, text, text, text, text
) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.place_online_order_service(
  uuid, public.order_fulfillment_type, public.payment_method, text, text, text, uuid, jsonb, jsonb, text, text, text, text
) TO service_role;

-- Update transition_order_status to promote pending manual UTR payment rows instead of duplicating
CREATE OR REPLACE FUNCTION public.transition_order_status(
  p_order_id uuid,
  p_next_status public.order_status,
  p_courier_name text DEFAULT NULL::text,
  p_tracking_awb text DEFAULT NULL::text,
  p_collect_payment_method public.payment_method DEFAULT NULL::payment_method,
  p_payment_ref text DEFAULT NULL::text,
  p_note text DEFAULT NULL::text,
  p_invoice_prefix text DEFAULT 'INV'::text,
  p_warranty_prefix text DEFAULT 'WRN'::text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path TO ''
AS $function$
DECLARE
  v_uid uuid := auth.uid();
  v_order public.orders%ROWTYPE;
  v_pending_pay_id uuid;
  v_item RECORD;
  v_red RECORD;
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
  PERFORM set_config('app.in_deals_rpc', '1', true);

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

    FOR v_red IN
      SELECT * FROM public.daily_deal_redemptions
      WHERE order_id = v_order.id AND status = 'reserved'
      FOR UPDATE
    LOOP
      UPDATE public.daily_deal_items
      SET reserved_qty = GREATEST(0, reserved_qty - v_red.quantity)
      WHERE id = v_red.deal_item_id;
      UPDATE public.daily_deal_redemptions
      SET status = 'released'
      WHERE id = v_red.id;
    END LOOP;

    UPDATE public.payments
    SET status = 'failed',
        notes = COALESCE(NULLIF(trim(p_note), ''), 'Order cancelled prior to payment capture')
    WHERE order_id = v_order.id AND status = 'pending';

    UPDATE public.orders
    SET status = 'cancelled', cancelled_at = now(), notes = COALESCE(NULLIF(trim(p_note), ''), notes)
    WHERE id = v_order.id;

    PERFORM set_config('app.in_inventory_rpc', '', true);
    PERFORM set_config('app.in_commerce_rpc', '', true);
    PERFORM set_config('app.in_deals_rpc', '', true);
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
      SELECT id INTO v_pending_pay_id
      FROM public.payments
      WHERE order_id = v_order.id AND status = 'pending'
      ORDER BY created_at DESC
      LIMIT 1
      FOR UPDATE;

      IF v_pending_pay_id IS NOT NULL THEN
        UPDATE public.payments
        SET method = p_collect_payment_method,
            status = 'captured',
            provider_ref = COALESCE(NULLIF(trim(COALESCE(p_payment_ref, '')), ''), provider_ref),
            recorded_by = v_uid,
            paid_at = now()
        WHERE id = v_pending_pay_id;
      ELSE
        INSERT INTO public.payments (
          organization_id, branch_id, customer_id, order_id,
          method, status, amount_paise, provider, provider_ref, recorded_by
        ) VALUES (
          v_order.organization_id, v_order.branch_id, v_order.customer_id, v_order.id,
          p_collect_payment_method, 'captured', v_order.total_paise, 'manual',
          NULLIF(trim(COALESCE(p_payment_ref, '')), ''), v_uid
        );
      END IF;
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
          organization_id, sale_id, variant_id, device_unit_id, deal_item_id,
          title_snapshot, sku_snapshot, unit_code_snapshot, imei_last4_snapshot,
          quantity, unit_price_paise, taxable_paise, gst_paise, gst_rate_bps,
          line_total_paise, warranty_months
        ) VALUES (
          v_order.organization_id, v_sale_id, v_item.variant_id, v_item.device_unit_id, v_item.deal_item_id,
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

    FOR v_red IN
      SELECT * FROM public.daily_deal_redemptions
      WHERE order_id = v_order.id AND status = 'reserved'
      FOR UPDATE
    LOOP
      UPDATE public.daily_deal_items
      SET reserved_qty = GREATEST(0, reserved_qty - v_red.quantity),
          redeemed_qty = redeemed_qty + v_red.quantity
      WHERE id = v_red.deal_item_id;
      UPDATE public.daily_deal_redemptions
      SET status = 'redeemed', sale_id = v_sale_id
      WHERE id = v_red.id;
      PERFORM private.log_deal_event_internal(
        v_order.organization_id, v_red.deal_id, v_order.branch_id, 'conversion', 'order'
      );
    END LOOP;
  END IF;

  UPDATE public.orders
  SET status = p_next_status,
      stock_finalized = CASE WHEN v_finalize_stock THEN true ELSE stock_finalized END,
      courier_name = COALESCE(NULLIF(trim(COALESCE(p_courier_name, '')), ''), courier_name),
      tracking_awb = COALESCE(NULLIF(trim(COALESCE(p_tracking_awb, '')), ''), tracking_awb),
      fulfilled_at = CASE WHEN p_next_status = 'delivered' THEN now() ELSE fulfilled_at END,
      notes = COALESCE(NULLIF(trim(COALESCE(p_note, '')), ''), notes)
  WHERE id = v_order.id;

  PERFORM set_config('app.in_inventory_rpc', '', true);
  PERFORM set_config('app.in_commerce_rpc', '', true);
  PERFORM set_config('app.in_deals_rpc', '', true);

  RETURN jsonb_build_object('order_id', v_order.id, 'status', p_next_status, 'sale_id', v_sale_id);
EXCEPTION WHEN OTHERS THEN
  PERFORM set_config('app.in_inventory_rpc', '', true);
  PERFORM set_config('app.in_commerce_rpc', '', true);
  PERFORM set_config('app.in_deals_rpc', '', true);
  RAISE;
END;
$function$;

-- Owner/Manager/Accountant verification action for pending manual UTR payments
CREATE OR REPLACE FUNCTION public.verify_manual_order_payment(
  p_payment_id uuid,
  p_decision text,
  p_verified_ref text DEFAULT NULL::text,
  p_note text DEFAULT NULL::text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path TO ''
AS $function$
DECLARE
  v_uid uuid := auth.uid();
  v_payment public.payments%ROWTYPE;
  v_clean_ref text;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF p_decision NOT IN ('captured', 'failed') THEN
    RAISE EXCEPTION 'Verification decision must be captured or failed';
  END IF;

  SELECT * INTO v_payment FROM public.payments WHERE id = p_payment_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Payment entry not found';
  END IF;

  IF NOT (
    private.has_branch_permission(v_payment.branch_id, 'orders.manage')
    OR private.has_branch_permission(v_payment.branch_id, 'finance.refund')
  ) THEN
    RAISE EXCEPTION 'Missing permission to verify branch payments';
  END IF;

  IF v_payment.status <> 'pending' THEN
    RAISE EXCEPTION 'Payment is already finalized as %', v_payment.status;
  END IF;

  v_clean_ref := NULLIF(upper(regexp_replace(trim(COALESCE(p_verified_ref, '')), '\s+', '', 'g')), '');

  PERFORM set_config('app.in_commerce_rpc', '1', true);

  UPDATE public.payments
  SET status = p_decision::public.payment_status,
      provider_ref = COALESCE(v_clean_ref, provider_ref),
      paid_at = CASE WHEN p_decision = 'captured' THEN now() ELSE paid_at END,
      recorded_by = v_uid,
      notes = COALESCE(
        NULLIF(trim(COALESCE(p_note, '')), ''),
        CASE WHEN p_decision = 'captured' THEN 'Manual UTR verified and captured' ELSE 'Submitted UTR rejected during verification' END
      )
  WHERE id = v_payment.id;

  IF v_payment.order_id IS NOT NULL THEN
    UPDATE public.orders
    SET payment_status = p_decision::public.payment_status
    WHERE id = v_payment.order_id;
  END IF;

  PERFORM set_config('app.in_commerce_rpc', '', true);

  RETURN jsonb_build_object(
    'payment_id', v_payment.id,
    'order_id', v_payment.order_id,
    'status', p_decision
  );
EXCEPTION WHEN OTHERS THEN
  PERFORM set_config('app.in_commerce_rpc', '', true);
  RAISE;
END;
$function$;

REVOKE ALL ON FUNCTION public.verify_manual_order_payment(uuid, text, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.verify_manual_order_payment(uuid, text, text, text) TO authenticated;

-- ============================================================================
-- Stage 14 (Canonical): Payment QR Sync, Private Payment Proof Screenshots,
-- Store Collect On/Off Toggle & Store Collect Surprise Gift
-- ============================================================================

ALTER TABLE public.payments
  ADD COLUMN IF NOT EXISTS payment_proof_path text;

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS surprise_gift_included boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS surprise_gift_note text;

CREATE TABLE IF NOT EXISTS public.storefront_pickup_settings (
  organization_id uuid PRIMARY KEY REFERENCES public.organizations(id) ON DELETE CASCADE,
  store_collect_enabled boolean NOT NULL DEFAULT true,
  store_collect_label text NOT NULL DEFAULT 'Store Collect (Branch Pickup)',
  surprise_gift_enabled boolean NOT NULL DEFAULT false,
  surprise_gift_title text NOT NULL DEFAULT 'Complimentary Store Collect Surprise Gift',
  surprise_gift_description text NOT NULL DEFAULT 'Pick up your device at our store counter and receive an exclusive surprise accessory gift!',
  surprise_gift_min_order_paise bigint NOT NULL DEFAULT 0 CHECK (surprise_gift_min_order_paise >= 0),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.storefront_pickup_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.storefront_pickup_settings FORCE ROW LEVEL SECURITY;

REVOKE ALL ON public.storefront_pickup_settings FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.storefront_pickup_settings TO anon, authenticated;

CREATE POLICY storefront_pickup_anon_select ON public.storefront_pickup_settings
  FOR SELECT TO anon USING (true);

CREATE POLICY storefront_pickup_auth_select ON public.storefront_pickup_settings
  FOR SELECT TO authenticated USING (true);

INSERT INTO public.storefront_pickup_settings (organization_id)
SELECT id FROM public.organizations
ON CONFLICT (organization_id) DO NOTHING;

CREATE OR REPLACE FUNCTION private.sync_pickup_settings()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    IF OLD.category = 'courier_partner' AND OLD.provider = 'store_collect' THEN
      INSERT INTO public.storefront_pickup_settings (organization_id)
      VALUES (OLD.organization_id)
      ON CONFLICT (organization_id) DO UPDATE SET
        store_collect_enabled = true,
        store_collect_label = 'Store Collect (Branch Pickup)',
        surprise_gift_enabled = false,
        updated_at = now();
    END IF;
    RETURN OLD;
  END IF;

  IF NEW.category = 'courier_partner' AND NEW.provider = 'store_collect' THEN
    INSERT INTO public.storefront_pickup_settings (
      organization_id,
      store_collect_enabled,
      store_collect_label,
      surprise_gift_enabled,
      surprise_gift_title,
      surprise_gift_description,
      surprise_gift_min_order_paise,
      updated_at
    ) VALUES (
      NEW.organization_id,
      NEW.is_enabled,
      COALESCE(NULLIF(trim(NEW.display_name), ''), 'Store Collect (Branch Pickup)'),
      COALESCE((NEW.public_config->>'surpriseGiftEnabled')::boolean, false),
      COALESCE(NULLIF(trim(COALESCE(NEW.public_config->>'surpriseGiftTitle', '')), ''), 'Complimentary Store Collect Surprise Gift'),
      COALESCE(NULLIF(trim(COALESCE(NEW.public_config->>'surpriseGiftDescription', '')), ''), 'Receive a complimentary surprise gift when you collect your order in person at our branch.'),
      GREATEST(0, COALESCE((NEW.public_config->>'surpriseGiftMinOrderRupees')::bigint, 0) * 100),
      now()
    )
    ON CONFLICT (organization_id) DO UPDATE SET
      store_collect_enabled = EXCLUDED.store_collect_enabled,
      store_collect_label = EXCLUDED.store_collect_label,
      surprise_gift_enabled = EXCLUDED.surprise_gift_enabled,
      surprise_gift_title = EXCLUDED.surprise_gift_title,
      surprise_gift_description = EXCLUDED.surprise_gift_description,
      surprise_gift_min_order_paise = EXCLUDED.surprise_gift_min_order_paise,
      updated_at = now();
  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION private.sync_pickup_settings() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_sync_pickup_settings ON public.organization_integrations;
CREATE TRIGGER trg_sync_pickup_settings
  AFTER INSERT OR UPDATE OR DELETE ON public.organization_integrations
  FOR EACH ROW EXECUTE FUNCTION private.sync_pickup_settings();

-- Update payment directory sync to include QR Code path safely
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
      'qrCodePath', NULLIF(trim(COALESCE(NEW.public_config->>'qrCodePath', '')), ''),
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

-- Storage read policy for authorized finance/orders staff viewing private customer payment proofs
CREATE POLICY private_operations_payment_proof_read ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'private-operations'
    AND (storage.foldername(name))[1] = 'payment-proofs'
    AND (storage.foldername(name))[2] ~ '^[0-9a-fA-F-]{36}$'
    AND (
      (SELECT private.has_branch_permission(((storage.foldername(name))[2])::uuid, 'orders.manage'))
      OR (SELECT private.has_branch_permission(((storage.foldername(name))[2])::uuid, 'finance.view'))
      OR (SELECT private.has_branch_permission(((storage.foldername(name))[2])::uuid, 'finance.refund'))
    )
  );

-- Extend place_online_order_service cleanly to accept payment proof screenshot + enforce Store Collect & Surprise Gift
DROP FUNCTION IF EXISTS public.place_online_order_service(
  uuid, public.order_fulfillment_type, public.payment_method, text, text, text, uuid, jsonb, jsonb, text, text, text, text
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
  p_payment_ref text DEFAULT NULL::text,
  p_payment_proof_path text DEFAULT NULL::text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path TO ''
AS $function$
DECLARE
  v_branch public.branches%ROWTYPE;
  v_pickup_cfg public.storefront_pickup_settings%ROWTYPE;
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
  v_clean_proof text;
  v_gift_included boolean := false;
  v_gift_note text := NULL;
BEGIN
  IF current_user NOT IN ('service_role', 'postgres') THEN
    RAISE EXCEPTION 'Unauthorized RPC caller';
  END IF;

  SELECT * INTO v_branch FROM public.branches WHERE id = p_branch_id;
  IF NOT FOUND OR NOT v_branch.is_active OR v_branch.is_warehouse THEN
    RAISE EXCEPTION 'Selected fulfillment branch is unavailable';
  END IF;

  SELECT * INTO v_pickup_cfg
  FROM public.storefront_pickup_settings
  WHERE organization_id = v_branch.organization_id;

  IF p_fulfillment_type = 'pickup' THEN
    IF FOUND AND NOT v_pickup_cfg.store_collect_enabled THEN
      RAISE EXCEPTION 'Store Collect is currently disabled by store management';
    END IF;
    IF NOT v_branch.supports_pickup THEN
      RAISE EXCEPTION 'Selected branch does not offer store pickup';
    END IF;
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

  v_clean_proof := NULLIF(trim(COALESCE(p_payment_proof_path, '')), '');
  IF v_clean_proof IS NOT NULL AND v_clean_proof !~ '^payment-proofs/[0-9a-fA-F-]{36}/[A-Za-z0-9._-]+$' THEN
    RAISE EXCEPTION 'Invalid payment proof storage path';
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

  IF p_fulfillment_type = 'pickup'
     AND COALESCE(v_pickup_cfg.surprise_gift_enabled, false) = true
     AND v_total >= COALESCE(v_pickup_cfg.surprise_gift_min_order_paise, 0) THEN
    v_gift_included := true;
    v_gift_note := COALESCE(
      NULLIF(trim(v_pickup_cfg.surprise_gift_title), ''),
      'Complimentary Store Collect Surprise Gift'
    );
  END IF;

  UPDATE public.orders
  SET subtotal_paise = v_subtotal,
      discount_paise = v_discount,
      tax_paise = v_tax,
      shipping_paise = v_shipping,
      total_paise = v_total,
      surprise_gift_included = v_gift_included,
      surprise_gift_note = v_gift_note
  WHERE id = v_order_id;

  IF (v_clean_ref IS NOT NULL OR v_clean_proof IS NOT NULL) AND v_total > 0 THEN
    INSERT INTO public.payments (
      organization_id, branch_id, customer_id, order_id,
      method, status, amount_paise, provider, provider_ref, payment_proof_path, recorded_by, notes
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
      v_clean_proof,
      p_profile_id,
      'Customer submitted manual payment details / screenshot at checkout (awaiting verification)'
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
    'payment_ref', v_clean_ref,
    'surprise_gift_included', v_gift_included,
    'surprise_gift_note', v_gift_note
  );
EXCEPTION WHEN OTHERS THEN
  PERFORM set_config('app.in_inventory_rpc', '', true);
  PERFORM set_config('app.in_commerce_rpc', '', true);
  PERFORM set_config('app.in_deals_rpc', '', true);
  RAISE;
END;
$function$;

REVOKE ALL ON FUNCTION public.place_online_order_service(
  uuid, public.order_fulfillment_type, public.payment_method, text, text, text, uuid, jsonb, jsonb, text, text, text, text, text
) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.place_online_order_service(
  uuid, public.order_fulfillment_type, public.payment_method, text, text, text, uuid, jsonb, jsonb, text, text, text, text, text
) TO service_role;

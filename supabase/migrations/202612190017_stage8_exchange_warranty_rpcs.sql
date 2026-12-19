-- ============================================================================
-- Stage 8B (Canonical): Exchange, Warranty Claims & Notifications RPCs
-- ============================================================================

CREATE OR REPLACE FUNCTION public.submit_exchange_request_service(
  p_branch_id uuid,
  p_customer_name text,
  p_customer_phone text,
  p_customer_email text,
  p_profile_id uuid,
  p_device_brand text,
  p_device_model text,
  p_storage_label text,
  p_device_age_months int,
  p_declared_condition text,
  p_defects_summary text DEFAULT NULL,
  p_repair_history text DEFAULT NULL,
  p_expected_price_paise bigint DEFAULT NULL,
  p_photo_paths jsonb DEFAULT '[]'::jsonb,
  p_exchange_prefix text DEFAULT 'EXC'
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
  v_branch public.branches%ROWTYPE;
  v_digits text;
  v_phone text;
  v_phone_hash text;
  v_customer_id uuid;
  v_req_id uuid;
  v_code text;
  v_clean_prefix text;
BEGIN
  IF current_user NOT IN ('service_role', 'postgres') THEN
    RAISE EXCEPTION 'Unauthorized RPC caller';
  END IF;

  SELECT * INTO v_branch FROM public.branches WHERE id = p_branch_id;
  IF NOT FOUND OR NOT v_branch.is_active OR NOT v_branch.supports_buyback THEN
    RAISE EXCEPTION 'Selected branch does not accept device buyback/exchange requests';
  END IF;

  v_digits := right(regexp_replace(COALESCE(p_customer_phone, ''), '\D', '', 'g'), 10);
  IF v_digits !~ '^[6-9][0-9]{9}$' THEN
    RAISE EXCEPTION 'Valid 10-digit Indian mobile number required';
  END IF;
  v_phone := '+91' || v_digits;
  v_phone_hash := encode(extensions.digest(convert_to(v_phone, 'UTF8'), 'sha256'), 'hex');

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

  v_clean_prefix := COALESCE(NULLIF(upper(regexp_replace(COALESCE(p_exchange_prefix, 'EXC'), '[^A-Z0-9]', '', 'g')), ''), 'EXC');
  v_code := v_clean_prefix || '-' || to_char(now(), 'YYMMDD') || '-' || upper(substring(replace(gen_random_uuid()::text, '-', '') FROM 1 FOR 5));

  INSERT INTO public.exchange_requests (
    organization_id, branch_id, customer_id, exchange_code,
    device_brand, device_model, storage_label, device_age_months,
    declared_condition, defects_summary, repair_history, expected_price_paise,
    photo_paths, status, tracking_phone_hash
  ) VALUES (
    v_branch.organization_id, v_branch.id, v_customer_id, v_code,
    trim(p_device_brand), trim(p_device_model), trim(p_storage_label), p_device_age_months,
    p_declared_condition, NULLIF(trim(COALESCE(p_defects_summary, '')), ''),
    NULLIF(trim(COALESCE(p_repair_history, '')), ''), p_expected_price_paise,
    COALESCE(p_photo_paths, '[]'::jsonb), 'submitted', v_phone_hash
  )
  RETURNING id INTO v_req_id;

  INSERT INTO public.notifications (
    organization_id, branch_id, profile_id, customer_id, channel,
    event_type, title, body, metadata
  ) VALUES (
    v_branch.organization_id, v_branch.id, p_profile_id, v_customer_id, 'in_app',
    'exchange_submitted',
    'Exchange Request ' || v_code || ' Submitted',
    trim(p_device_brand) || ' ' || trim(p_device_model) || ' queued for inspection at ' || v_branch.name || '.',
    jsonb_build_object('exchange_code', v_code, 'request_id', v_req_id)
  );

  RETURN jsonb_build_object(
    'request_id', v_req_id,
    'exchange_code', v_code,
    'branch_name', v_branch.name,
    'branch_city', v_branch.city
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.decide_exchange_offer_service(
  p_exchange_code text,
  p_phone text,
  p_valuation_id uuid,
  p_decision text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
  v_digits text;
  v_phone_hash text;
  v_req public.exchange_requests%ROWTYPE;
  v_val public.exchange_valuations%ROWTYPE;
  v_cust_profile uuid;
  v_next_status public.exchange_status;
BEGIN
  IF current_user NOT IN ('service_role', 'postgres') THEN
    RAISE EXCEPTION 'Unauthorized RPC caller';
  END IF;
  IF p_decision NOT IN ('accepted', 'declined') THEN
    RAISE EXCEPTION 'Decision must be accepted or declined';
  END IF;

  v_digits := right(regexp_replace(COALESCE(p_phone, ''), '\D', '', 'g'), 10);
  IF v_digits !~ '^[6-9][0-9]{9}$' THEN RAISE EXCEPTION 'Valid 10-digit Indian mobile required'; END IF;
  v_phone_hash := encode(extensions.digest(convert_to('+91' || v_digits, 'UTF8'), 'sha256'), 'hex');

  SELECT * INTO v_req
  FROM public.exchange_requests
  WHERE exchange_code = upper(trim(p_exchange_code)) AND tracking_phone_hash = v_phone_hash
  FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Exchange request verification failed'; END IF;

  SELECT * INTO v_val
  FROM public.exchange_valuations
  WHERE id = p_valuation_id AND request_id = v_req.id
  FOR UPDATE;
  IF NOT FOUND OR v_val.status <> 'offered' THEN
    RAISE EXCEPTION 'Offer is no longer pending decision';
  END IF;

  PERFORM set_config('app.in_exchange_rpc', '1', true);
  v_next_status := CASE WHEN p_decision = 'accepted' THEN 'accepted'::public.exchange_status ELSE 'rejected'::public.exchange_status END;

  UPDATE public.exchange_valuations
  SET status = p_decision, customer_responded_at = now()
  WHERE id = v_val.id;

  UPDATE public.exchange_requests SET status = v_next_status WHERE id = v_req.id;
  SELECT profile_id INTO v_cust_profile FROM public.customers WHERE id = v_req.customer_id;

  INSERT INTO public.notifications (
    organization_id, branch_id, profile_id, customer_id, channel, event_type, title, body, metadata
  ) VALUES (
    v_req.organization_id, v_req.branch_id, v_cust_profile, v_req.customer_id, 'in_app',
    'exchange_offer_' || p_decision,
    'Exchange ' || v_req.exchange_code || ' Offer ' || initcap(p_decision),
    'Customer ' || p_decision || ' buyback valuation for ' || v_req.device_brand || ' ' || v_req.device_model || '.',
    jsonb_build_object('exchange_code', v_req.exchange_code, 'request_id', v_req.id, 'decision', p_decision)
  );

  PERFORM set_config('app.in_exchange_rpc', '', true);
  RETURN jsonb_build_object('request_id', v_req.id, 'status', v_next_status);
EXCEPTION WHEN OTHERS THEN
  PERFORM set_config('app.in_exchange_rpc', '', true);
  RAISE;
END;
$$;

CREATE OR REPLACE FUNCTION public.decide_exchange_offer(p_valuation_id uuid, p_decision text)
RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
DECLARE v_uid uuid := auth.uid(); v_val public.exchange_valuations%ROWTYPE; v_req public.exchange_requests%ROWTYPE; v_next_status public.exchange_status;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
  IF p_decision NOT IN ('accepted', 'declined') THEN RAISE EXCEPTION 'Decision must be accepted or declined'; END IF;
  SELECT * INTO v_val FROM public.exchange_valuations WHERE id = p_valuation_id FOR UPDATE;
  IF NOT FOUND OR v_val.status <> 'offered' THEN RAISE EXCEPTION 'Offer is not pending customer response'; END IF;
  SELECT * INTO v_req FROM public.exchange_requests WHERE id = v_val.request_id FOR UPDATE;
  IF NOT FOUND OR NOT private.is_customer_owner(v_req.customer_id) THEN RAISE EXCEPTION 'Unauthorized to respond to this exchange offer'; END IF;
  PERFORM set_config('app.in_exchange_rpc', '1', true);
  v_next_status := CASE WHEN p_decision = 'accepted' THEN 'accepted'::public.exchange_status ELSE 'rejected'::public.exchange_status END;
  UPDATE public.exchange_valuations SET status = p_decision, customer_responded_at = now() WHERE id = v_val.id;
  UPDATE public.exchange_requests SET status = v_next_status WHERE id = v_req.id;
  INSERT INTO public.notifications (organization_id, branch_id, profile_id, customer_id, channel, event_type, title, body, metadata)
  VALUES (v_req.organization_id, v_req.branch_id, v_uid, v_req.customer_id, 'in_app', 'exchange_offer_' || p_decision,
    'Exchange ' || v_req.exchange_code || ' Offer ' || initcap(p_decision),
    'You ' || p_decision || ' the buyback valuation for ' || v_req.device_brand || ' ' || v_req.device_model || '.',
    jsonb_build_object('exchange_code', v_req.exchange_code, 'request_id', v_req.id, 'decision', p_decision));
  PERFORM set_config('app.in_exchange_rpc', '', true);
  RETURN jsonb_build_object('request_id', v_req.id, 'status', v_next_status);
EXCEPTION WHEN OTHERS THEN
  PERFORM set_config('app.in_exchange_rpc', '', true); RAISE;
END; $$;

CREATE OR REPLACE FUNCTION public.start_exchange_inspection(p_request_id uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
DECLARE v_uid uuid := auth.uid(); v_req public.exchange_requests%ROWTYPE;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
  SELECT * INTO v_req FROM public.exchange_requests WHERE id = p_request_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Exchange request not found'; END IF;
  IF NOT private.has_branch_permission(v_req.branch_id, 'exchange.inspect') THEN RAISE EXCEPTION 'Missing exchange.inspect permission for branch'; END IF;
  IF v_req.status <> 'submitted' THEN RAISE EXCEPTION 'Only submitted requests can move to under_inspection'; END IF;
  PERFORM set_config('app.in_exchange_rpc', '1', true);
  UPDATE public.exchange_requests SET status = 'under_inspection' WHERE id = v_req.id;
  PERFORM set_config('app.in_exchange_rpc', '', true);
  RETURN jsonb_build_object('request_id', v_req.id, 'status', 'under_inspection');
EXCEPTION WHEN OTHERS THEN
  PERFORM set_config('app.in_exchange_rpc', '', true); RAISE;
END; $$;

CREATE OR REPLACE FUNCTION public.submit_exchange_offer(
  p_request_id uuid, p_offered_amount_paise bigint, p_grade public.device_condition_grade,
  p_battery_verified boolean, p_battery_pct int, p_screen_condition text, p_body_condition text,
  p_defects_found text DEFAULT NULL, p_inspector_notes text DEFAULT NULL
)
RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
DECLARE v_uid uuid := auth.uid(); v_req public.exchange_requests%ROWTYPE; v_cust_profile uuid; v_val_id uuid;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
  SELECT * INTO v_req FROM public.exchange_requests WHERE id = p_request_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Exchange request not found'; END IF;
  IF NOT private.has_branch_permission(v_req.branch_id, 'exchange.inspect') THEN RAISE EXCEPTION 'Missing exchange.inspect permission for branch'; END IF;
  IF v_req.status NOT IN ('submitted', 'under_inspection', 'offer_sent') THEN RAISE EXCEPTION 'Cannot send offer in current status %', v_req.status; END IF;
  PERFORM set_config('app.in_exchange_rpc', '1', true);
  UPDATE public.exchange_valuations SET status = 'superseded' WHERE request_id = v_req.id AND status = 'offered';
  INSERT INTO public.exchange_valuations (
    organization_id, branch_id, request_id, inspector_id, inspection_grade, battery_verified, battery_pct,
    screen_condition, body_condition, defects_found, inspector_notes, offered_amount_paise, status
  ) VALUES (
    v_req.organization_id, v_req.branch_id, v_req.id, v_uid, p_grade, COALESCE(p_battery_verified, false),
    CASE WHEN COALESCE(p_battery_verified, false) THEN p_battery_pct ELSE NULL END,
    trim(p_screen_condition), trim(p_body_condition), NULLIF(trim(COALESCE(p_defects_found, '')), ''),
    NULLIF(trim(COALESCE(p_inspector_notes, '')), ''), p_offered_amount_paise, 'offered'
  ) RETURNING id INTO v_val_id;
  UPDATE public.exchange_requests SET status = 'offer_sent' WHERE id = v_req.id;
  SELECT profile_id INTO v_cust_profile FROM public.customers WHERE id = v_req.customer_id;
  INSERT INTO public.notifications (organization_id, branch_id, profile_id, customer_id, channel, event_type, title, body, metadata)
  VALUES (v_req.organization_id, v_req.branch_id, v_cust_profile, v_req.customer_id, 'in_app', 'exchange_offer_sent',
    'Buyback Offer Ready (' || v_req.exchange_code || ')',
    'Grade ' || p_grade::text || ' valuation generated. Open /exchange or /account to respond.',
    jsonb_build_object('exchange_code', v_req.exchange_code, 'request_id', v_req.id, 'valuation_id', v_val_id));
  PERFORM set_config('app.in_exchange_rpc', '', true);
  RETURN jsonb_build_object('valuation_id', v_val_id, 'status', 'offer_sent');
EXCEPTION WHEN OTHERS THEN
  PERFORM set_config('app.in_exchange_rpc', '', true); RAISE;
END; $$;

CREATE OR REPLACE FUNCTION public.approve_exchange_buyback(
  p_request_id uuid, p_variant_id uuid, p_imei_1 text, p_imei_2 text, p_serial_number text,
  p_selling_price_paise bigint, p_warranty_months int DEFAULT 6
)
RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
DECLARE
  v_uid uuid := auth.uid(); v_req public.exchange_requests%ROWTYPE; v_val public.exchange_valuations%ROWTYPE;
  v_var public.product_variants%ROWTYPE; v_cust_profile uuid; v_unit_id uuid; v_unit_code text;
  v_before int; v_after int; v_admit_condition public.device_condition_type;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
  SELECT * INTO v_req FROM public.exchange_requests WHERE id = p_request_id FOR UPDATE;
  IF NOT FOUND OR v_req.status <> 'accepted' THEN RAISE EXCEPTION 'Device may enter inventory ONLY after customer acceptance & final approval'; END IF;
  IF NOT private.has_branch_permission(v_req.branch_id, 'exchange.approve') THEN RAISE EXCEPTION 'Missing exchange.approve permission for branch'; END IF;
  SELECT * INTO v_val FROM public.exchange_valuations WHERE request_id = v_req.id AND status = 'accepted' ORDER BY created_at DESC LIMIT 1;
  IF NOT FOUND THEN RAISE EXCEPTION 'No accepted valuation record found for this exchange'; END IF;
  SELECT * INTO v_var FROM public.product_variants WHERE id = p_variant_id;
  IF NOT FOUND OR v_var.organization_id <> v_req.organization_id THEN RAISE EXCEPTION 'Target catalogue variant not found'; END IF;
  v_admit_condition := CASE WHEN v_var.condition_type = 'new' THEN 'pre_owned'::public.device_condition_type ELSE v_var.condition_type END;
  PERFORM set_config('app.in_inventory_rpc', '1', true);
  PERFORM set_config('app.in_exchange_rpc', '1', true);
  v_unit_code := 'UNT-' || upper(substring(replace(gen_random_uuid()::text, '-', '') FROM 1 FOR 8));
  INSERT INTO public.device_units (
    organization_id, branch_id, variant_id, unit_code, imei_last4, condition_type, condition_grade,
    battery_health_verified, battery_health_pct, screen_condition, body_condition, warranty_months,
    selling_price_paise, status, is_listed_online, notes
  ) VALUES (
    v_req.organization_id, v_req.branch_id, p_variant_id, v_unit_code, right(trim(p_imei_1), 4),
    v_admit_condition, v_val.inspection_grade, v_val.battery_verified, v_val.battery_pct,
    v_val.screen_condition, v_val.body_condition, p_warranty_months, p_selling_price_paise,
    'in_stock', true, 'Admitted via exchange ' || v_req.exchange_code
  ) RETURNING id INTO v_unit_id;
  INSERT INTO public.device_unit_identifiers (device_unit_id, organization_id, branch_id, imei_1, imei_2, serial_number)
  VALUES (v_unit_id, v_req.organization_id, v_req.branch_id, trim(p_imei_1), NULLIF(trim(COALESCE(p_imei_2, '')), ''), NULLIF(trim(COALESCE(p_serial_number, '')), ''));
  INSERT INTO public.device_unit_costs (device_unit_id, organization_id, branch_id, purchase_price_paise)
  VALUES (v_unit_id, v_req.organization_id, v_req.branch_id, v_val.offered_amount_paise);
  INSERT INTO public.inventory_balances (organization_id, branch_id, variant_id, on_hand_qty)
  VALUES (v_req.organization_id, v_req.branch_id, p_variant_id, 0) ON CONFLICT (branch_id, variant_id) DO NOTHING;
  SELECT on_hand_qty INTO v_before FROM public.inventory_balances WHERE branch_id = v_req.branch_id AND variant_id = p_variant_id FOR UPDATE;
  v_after := v_before + 1;
  UPDATE public.inventory_balances SET on_hand_qty = v_after WHERE branch_id = v_req.branch_id AND variant_id = p_variant_id;
  INSERT INTO public.inventory_movements (
    organization_id, branch_id, variant_id, device_unit_id, movement_type, quantity_delta, before_qty, after_qty,
    unit_cost_paise, reference_type, reference_id, note, actor_user_id
  ) VALUES (
    v_req.organization_id, v_req.branch_id, p_variant_id, v_unit_id, 'exchange_in', 1, v_before, v_after,
    v_val.offered_amount_paise, 'exchange_request', v_req.id::text, v_req.exchange_code, v_uid
  );
  UPDATE public.exchange_requests SET status = 'completed', admitted_device_unit_id = v_unit_id, completed_at = now() WHERE id = v_req.id;
  SELECT profile_id INTO v_cust_profile FROM public.customers WHERE id = v_req.customer_id;
  INSERT INTO public.notifications (organization_id, branch_id, profile_id, customer_id, channel, event_type, title, body, metadata)
  VALUES (v_req.organization_id, v_req.branch_id, v_cust_profile, v_req.customer_id, 'in_app', 'exchange_completed',
    'Exchange ' || v_req.exchange_code || ' Completed', 'Buyback approved and unit ' || v_unit_code || ' admitted into branch stock.',
    jsonb_build_object('exchange_code', v_req.exchange_code, 'unit_id', v_unit_id, 'unit_code', v_unit_code));
  PERFORM set_config('app.in_inventory_rpc', '', true);
  PERFORM set_config('app.in_exchange_rpc', '', true);
  RETURN jsonb_build_object('unit_id', v_unit_id, 'unit_code', v_unit_code, 'after_qty', v_after);
EXCEPTION WHEN OTHERS THEN
  PERFORM set_config('app.in_inventory_rpc', '', true);
  PERFORM set_config('app.in_exchange_rpc', '', true); RAISE;
END; $$;

CREATE OR REPLACE FUNCTION public.submit_warranty_claim(
  p_warranty_id uuid, p_issue_description text, p_claim_prefix text DEFAULT 'CLM'
)
RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
DECLARE v_uid uuid := auth.uid(); v_w public.warranties%ROWTYPE; v_cust_profile uuid; v_clean_prefix text; v_code text; v_claim_id uuid;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
  SELECT * INTO v_w FROM public.warranties WHERE id = p_warranty_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Warranty record not found'; END IF;
  IF v_w.status <> 'active' OR v_w.ends_at < now() THEN RAISE EXCEPTION 'Warranty is expired or inactive and cannot accept new claims'; END IF;
  IF NOT private.is_customer_owner(v_w.customer_id) AND NOT private.has_branch_permission(v_w.branch_id, 'repairs.intake') THEN
    RAISE EXCEPTION 'Unauthorized to file claim on this warranty';
  END IF;
  IF length(trim(COALESCE(p_issue_description, ''))) < 10 THEN RAISE EXCEPTION 'Describe the issue in at least 10 characters'; END IF;
  PERFORM set_config('app.in_exchange_rpc', '1', true);
  v_clean_prefix := COALESCE(NULLIF(upper(regexp_replace(COALESCE(p_claim_prefix, 'CLM'), '[^A-Z0-9]', '', 'g')), ''), 'CLM');
  v_code := v_clean_prefix || '-' || to_char(now(), 'YYMMDD') || '-' || upper(substring(replace(gen_random_uuid()::text, '-', '') FROM 1 FOR 5));
  INSERT INTO public.warranty_claims (organization_id, branch_id, warranty_id, customer_id, claim_code, issue_description)
  VALUES (v_w.organization_id, v_w.branch_id, v_w.id, v_w.customer_id, v_code, trim(p_issue_description)) RETURNING id INTO v_claim_id;
  SELECT profile_id INTO v_cust_profile FROM public.customers WHERE id = v_w.customer_id;
  INSERT INTO public.notifications (organization_id, branch_id, profile_id, customer_id, channel, event_type, title, body, metadata)
  VALUES (v_w.organization_id, v_w.branch_id, v_cust_profile, v_w.customer_id, 'in_app', 'warranty_claim_submitted',
    'Warranty Claim ' || v_code || ' Logged', 'Claim received for warranty ' || v_w.warranty_number || '. Service desk will review shortly.',
    jsonb_build_object('claim_id', v_claim_id, 'claim_code', v_code, 'warranty_number', v_w.warranty_number));
  PERFORM set_config('app.in_exchange_rpc', '', true);
  RETURN jsonb_build_object('claim_id', v_claim_id, 'claim_code', v_code);
EXCEPTION WHEN OTHERS THEN
  PERFORM set_config('app.in_exchange_rpc', '', true); RAISE;
END; $$;

CREATE OR REPLACE FUNCTION public.update_warranty_claim_status(
  p_claim_id uuid, p_status public.warranty_claim_status, p_resolution_notes text DEFAULT NULL
)
RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
DECLARE v_uid uuid := auth.uid(); v_c public.warranty_claims%ROWTYPE; v_cust_profile uuid;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
  SELECT * INTO v_c FROM public.warranty_claims WHERE id = p_claim_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Warranty claim not found'; END IF;
  IF NOT private.has_branch_permission(v_c.branch_id, 'repairs.intake') AND NOT private.has_branch_permission(v_c.branch_id, 'orders.manage') THEN
    RAISE EXCEPTION 'Missing branch permission to update warranty claim';
  END IF;
  PERFORM set_config('app.in_exchange_rpc', '1', true);
  UPDATE public.warranty_claims SET status = p_status,
    resolution_notes = COALESCE(NULLIF(trim(COALESCE(p_resolution_notes, '')), ''), resolution_notes),
    handled_by = v_uid, resolved_at = CASE WHEN p_status IN ('resolved', 'rejected') THEN now() ELSE resolved_at END
  WHERE id = v_c.id;
  SELECT profile_id INTO v_cust_profile FROM public.customers WHERE id = v_c.customer_id;
  INSERT INTO public.notifications (organization_id, branch_id, profile_id, customer_id, channel, event_type, title, body, metadata)
  VALUES (v_c.organization_id, v_c.branch_id, v_cust_profile, v_c.customer_id, 'in_app', 'warranty_claim_' || p_status::text,
    'Warranty Claim ' || v_c.claim_code || ' — ' || initcap(p_status::text),
    COALESCE(NULLIF(trim(COALESCE(p_resolution_notes, '')), ''), 'Warranty claim status updated.'),
    jsonb_build_object('claim_id', v_c.id, 'claim_code', v_c.claim_code, 'status', p_status));
  PERFORM set_config('app.in_exchange_rpc', '', true);
  RETURN jsonb_build_object('claim_id', v_c.id, 'status', p_status);
EXCEPTION WHEN OTHERS THEN
  PERFORM set_config('app.in_exchange_rpc', '', true); RAISE;
END; $$;

REVOKE ALL ON FUNCTION public.submit_exchange_request_service(
  uuid, text, text, text, uuid, text, text, text, int, text, text, text, bigint, jsonb, text
) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.decide_exchange_offer_service(text, text, uuid, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.submit_exchange_request_service(
  uuid, text, text, text, uuid, text, text, text, int, text, text, text, bigint, jsonb, text
) TO service_role;
GRANT EXECUTE ON FUNCTION public.decide_exchange_offer_service(text, text, uuid, text) TO service_role;

REVOKE ALL ON FUNCTION public.decide_exchange_offer(uuid, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.start_exchange_inspection(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.submit_exchange_offer(uuid, bigint, public.device_condition_grade, boolean, int, text, text, text, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.approve_exchange_buyback(uuid, uuid, text, text, text, bigint, int) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.submit_warranty_claim(uuid, text, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.update_warranty_claim_status(uuid, public.warranty_claim_status, text) FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.decide_exchange_offer(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.start_exchange_inspection(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.submit_exchange_offer(uuid, bigint, public.device_condition_grade, boolean, int, text, text, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.approve_exchange_buyback(uuid, uuid, text, text, text, bigint, int) TO authenticated;
GRANT EXECUTE ON FUNCTION public.submit_warranty_claim(uuid, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.update_warranty_claim_status(uuid, public.warranty_claim_status, text) TO authenticated;

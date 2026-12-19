-- ============================================================================
-- Stage 5 Follow-up: Grant service_role minimal usage on private schema helpers
-- needed by Edge Functions (commerce-checkout / repairs / exchange / deals).
-- ============================================================================

GRANT USAGE ON SCHEMA private TO service_role;
GRANT EXECUTE ON FUNCTION private.uuid_generate_v7() TO service_role;
GRANT EXECUTE ON FUNCTION private.compute_gst_line(bigint, int, int, boolean, bigint) TO service_role;
GRANT EXECUTE ON FUNCTION private.set_updated_at() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION private.require_commerce_rpc_context() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION private.require_inventory_rpc_context() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION private.prevent_commerce_delete() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION private.log_audit_event() TO authenticated, service_role;

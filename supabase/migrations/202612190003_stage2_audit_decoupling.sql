-- Audit logs must remain immutable historical records and must not carry
-- ON DELETE SET NULL foreign keys that conflict with trg_audit_logs_immutable.
ALTER TABLE public.audit_logs
  DROP CONSTRAINT IF EXISTS audit_logs_organization_id_fkey,
  DROP CONSTRAINT IF EXISTS audit_logs_branch_id_fkey,
  DROP CONSTRAINT IF EXISTS audit_logs_actor_user_id_fkey;

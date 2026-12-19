-- Add covering indexes for audit_logs.actor_user_id and branch_membership_permissions.granted_by
CREATE INDEX IF NOT EXISTS audit_logs_actor_user_idx
  ON public.audit_logs (actor_user_id)
  WHERE actor_user_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS branch_membership_perms_granted_by_idx
  ON public.branch_membership_permissions (granted_by)
  WHERE granted_by IS NOT NULL;

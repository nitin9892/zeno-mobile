-- ============================================================================
-- Stage 11 (Canonical): Edge Function Distributed Rate Limits (Private Schema)
-- ============================================================================

CREATE TABLE IF NOT EXISTS private.edge_rate_limits (
  bucket_key text PRIMARY KEY,
  hit_count int NOT NULL DEFAULT 1,
  window_start timestamptz NOT NULL DEFAULT now()
);

GRANT ALL ON TABLE private.edge_rate_limits TO service_role;

CREATE OR REPLACE FUNCTION public.consume_edge_rate_limit(
  p_bucket_key text,
  p_max_hits int DEFAULT 20,
  p_window_seconds int DEFAULT 60
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
  v_now timestamptz := now();
  v_row private.edge_rate_limits%ROWTYPE;
BEGIN
  IF current_user NOT IN ('service_role', 'postgres') THEN
    RAISE EXCEPTION 'Unauthorized rate limit caller';
  END IF;

  DELETE FROM private.edge_rate_limits
  WHERE window_start < v_now - interval '15 minutes';

  INSERT INTO private.edge_rate_limits (bucket_key, hit_count, window_start)
  VALUES (left(p_bucket_key, 180), 1, v_now)
  ON CONFLICT (bucket_key) DO UPDATE SET
    hit_count = CASE
      WHEN private.edge_rate_limits.window_start + make_interval(secs => p_window_seconds) <= v_now THEN 1
      ELSE private.edge_rate_limits.hit_count + 1
    END,
    window_start = CASE
      WHEN private.edge_rate_limits.window_start + make_interval(secs => p_window_seconds) <= v_now THEN v_now
      ELSE private.edge_rate_limits.window_start
    END
  RETURNING * INTO v_row;

  RETURN jsonb_build_object(
    'allowed', v_row.hit_count <= p_max_hits,
    'remaining', GREATEST(0, p_max_hits - v_row.hit_count)
  );
END;
$$;

REVOKE ALL ON FUNCTION public.consume_edge_rate_limit(text, int, int) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.consume_edge_rate_limit(text, int, int) TO service_role;

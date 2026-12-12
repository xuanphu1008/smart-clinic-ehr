update public.audit_logs
set occurred_at = occurred_at - interval '16 minutes'
where action = 'SHARE_VIEW'
  and actor_user_id is null
  and metadata ->> 'result' = 'DENIED'
  and occurred_at > now() - interval '15 minutes';

-- Dépôts client (ADR 0046) : la file vers Clio ne doit plus se bloquer (incident du 2026-12-22).
--
-- Constat en préprod : client_upload_claim renvoyait le fichier entier, encodé en base64, pour
-- plusieurs dépôts à la fois. Pour un fichier de 26 Mo, la requête dépassait la limite de 8 s de
-- l'API (statement_timeout du rôle authenticator) : elle était annulée, rien n'était réservé
-- (attempts restait à 0) et, comme le dépôt le plus ancien est toujours pris en premier, toute la
-- file restait bloquée. Après 2 jours, client_upload_expire marquait les dépôts « non transmis »
-- (STALE) et effaçait les fichiers, sans prévenir personne.
--
-- Correction :
--  1. client_upload_claim ne renvoie plus le fichier, seulement la liste de ses morceaux ; le
--     serveur lit chaque morceau (3 Mo au plus) avec client_upload_chunk, bien sous la limite.
--     Le serveur réserve un dépôt à la fois : un dépôt en difficulté consomme ses propres essais
--     (5, puis « non transmis ») et ne bloque plus les autres.
--  2. client_upload_expire ne déclare « non transmis » un dépôt en attente qu'après 7 jours (au
--     lieu de 2 : les essais ont lieu au fil des dépôts et à la synchronisation quotidienne) et
--     renvoie les dépôts concernés, pour que le serveur prévienne la cliente et l'avocat.
-- Fonctions réservées à service_role (synchronisation, usage permis, AGENTS.md §6).

-- 1 ------------------------------------------------------------------------------------------
-- Le type de retour change : la fonction est remplacée.
drop function public.client_upload_claim(int);

create function public.client_upload_claim(p_limit int default 1)
returns table (id uuid, matter_id uuid, file_name text, declared_type text, size_bytes bigint,
               clio_matter_id text, chunk_indexes int[])
language plpgsql volatile security definer set search_path = '' as $$
begin
  return query
  with todo as (
    select cu.id from public.client_uploads cu
     where cu.status = 'pending' and cu.next_attempt_at <= now()
     order by cu.next_attempt_at
     limit least(greatest(coalesce(p_limit, 1), 1), 5)
     for update skip locked
  ), claimed as (
    update public.client_uploads cu
       set attempts = cu.attempts + 1,
           next_attempt_at = now() + make_interval(mins => 5 * (cu.attempts + 1) * (cu.attempts + 1)),
           updated_at = now()
      from todo where cu.id = todo.id
    returning cu.id, cu.matter_id, cu.file_name, cu.declared_type, cu.size_bytes
  )
  select c.id, c.matter_id, c.file_name, c.declared_type, c.size_bytes, m.clio_matter_id,
         coalesce((select array_agg(ch.idx order by ch.idx)
                     from private.client_upload_chunks ch where ch.upload_id = c.id), '{}'::int[])
    from claimed c join public.matters m on m.id = c.matter_id;
end $$;

-- Un morceau du fichier (3 Mo au plus), en base64, d'un dépôt en attente seulement.
create function public.client_upload_chunk(p_id uuid, p_idx int)
returns text
language sql stable security definer set search_path = '' as $$
  select encode(ch.data, 'base64')
    from private.client_upload_chunks ch
    join public.client_uploads cu on cu.id = ch.upload_id
   where ch.upload_id = p_id and ch.idx = p_idx and cu.status = 'pending';
$$;

-- 2 ------------------------------------------------------------------------------------------
-- Le type de retour change (dépôts concernés au lieu d'un nombre) : la fonction est remplacée.
drop function public.client_upload_expire();

create function public.client_upload_expire()
returns table (id uuid, outcome text)
language plpgsql volatile security definer set search_path = '' as $$
begin
  return query
  with expired as (
    update public.client_uploads cu
       set status = case when cu.status = 'awaiting_file' then 'expired' else 'failed' end,
           last_error = case when cu.status = 'awaiting_file' then cu.last_error else 'STALE' end,
           updated_at = now()
     where (cu.status = 'awaiting_file' and cu.created_at < now() - interval '1 hour')
        or (cu.status = 'pending' and cu.created_at < now() - interval '7 days')
    returning cu.id, cu.status, cu.matter_id, cu.uploaded_by, cu.last_error
  ), purged as (
    delete from private.client_upload_chunks c using expired e where c.upload_id = e.id
  ), logged as (
    select audit.record('document.upload_failed', 'client_upload', e.id::text, e.matter_id,
                        jsonb_build_object('code', e.last_error), e.uploaded_by)
      from expired e where e.status = 'failed'
  )
  select e.id, e.status from expired e
   where (select count(*) from logged) >= 0;
end $$;

revoke all on function public.client_upload_claim(int) from public, anon, authenticated;
revoke all on function public.client_upload_chunk(uuid, int) from public, anon, authenticated;
revoke all on function public.client_upload_expire() from public, anon, authenticated;
grant execute on function public.client_upload_claim(int) to service_role;
grant execute on function public.client_upload_chunk(uuid, int) to service_role;
grant execute on function public.client_upload_expire() to service_role;

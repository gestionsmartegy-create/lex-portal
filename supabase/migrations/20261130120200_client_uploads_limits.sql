-- Dépôts des clients (ADR 0046) : limites demandées par la revue de sécurité.
--  1. Volume « en transit » plafonné : 50 Mo par client et 300 Mo pour tout le portail (fichiers pas
--     encore transmis à Clio). Une seule session ne peut pas remplir la base.
--  2. Un morceau ne se réécrit pas : chaque morceau n'est envoyé qu'une fois (pas d'écritures en boucle).
--  3. Expiration : une préparation abandonnée (1 h) ET un dépôt jamais transmis après 2 jours
--     (simulateur, dossier jamais lié à Clio) ; le fichier est effacé, le client voit « Non transmis ».
-- Le nom est aussi nettoyé côté serveur (extension du type réel, caractères de mise en forme retirés).

-- 1 ------------------------------------------------------------------------------------------
create or replace function public.client_upload_create(p_matter uuid, p_request uuid, p_file_name text,
                                                       p_type text, p_size bigint)
returns uuid
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_uid  uuid := auth.uid();
  v_id   uuid;
  v_name text;
begin
  if v_uid is null or private.current_app_role() is distinct from 'client'
     or private.client_access_level(p_matter) is distinct from 'read_write' then
    raise exception 'not found' using errcode = 'P0002';
  end if;
  if p_request is not null and not exists (
       select 1 from public.document_requests r
        where r.id = p_request and r.matter_id = p_matter and r.requested_from = v_uid
          and r.status in ('pending', 'overdue')) then
    raise exception 'not found' using errcode = 'P0002';
  end if;
  if p_type is null or p_type not in (
       'application/pdf', 'image/jpeg', 'image/png', 'image/heic',
       'application/vnd.openxmlformats-officedocument.wordprocessingml.document')
     or p_size is null or p_size <= 0 or p_size > 26214400 then
    raise exception 'invalid file' using errcode = '22023';
  end if;
  -- Nom nettoyé : sans caractère de contrôle, de mise en forme (inversion d'affichage U+202E…)
  -- ni séparateur de chemin.
  v_name := left(btrim(regexp_replace(coalesce(p_file_name, ''),
                       '[[:cntrl:]/\\' || U&'\200B-\200F\202A-\202E\2060-\206F\FEFF' || ']', '', 'g')), 200);
  if v_name = '' then
    raise exception 'invalid file' using errcode = '22023';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('client_upload:' || v_uid::text, 0));
  if (select count(*) from public.client_uploads cu
       where cu.uploaded_by = v_uid and cu.created_at > now() - interval '1 hour') >= 20 then
    raise exception 'rate limited' using errcode = '54000';
  end if;
  -- Volume en transit (pas encore transmis ni effacé) : 50 Mo par client, 300 Mo en tout.
  if (select coalesce(sum(cu.size_bytes), 0) from public.client_uploads cu
       where cu.uploaded_by = v_uid and cu.status in ('awaiting_file', 'pending')) + p_size > 52428800
     or (select coalesce(sum(cu.size_bytes), 0) from public.client_uploads cu
          where cu.status in ('awaiting_file', 'pending')) + p_size > 314572800 then
    raise exception 'rate limited' using errcode = '54000';
  end if;
  insert into public.client_uploads (matter_id, request_id, uploaded_by, file_name, declared_type, size_bytes)
  values (p_matter, p_request, v_uid, v_name, p_type, p_size)
  returning id into v_id;
  return v_id;
end $$;

-- 2 ------------------------------------------------------------------------------------------
create or replace function public.client_upload_put_chunk(p_id uuid, p_index int, p_base64 text)
returns void language plpgsql volatile security definer set search_path = '' as $$
declare v_size bigint; v_data bytea; v_total bigint;
begin
  select cu.size_bytes into v_size from public.client_uploads cu
   where cu.id = p_id and cu.uploaded_by = auth.uid() and cu.status = 'awaiting_file'
     and cu.created_at > now() - interval '1 hour'
     and private.client_access_level(cu.matter_id) = 'read_write'
   for update;
  if not found then
    raise exception 'not found' using errcode = 'P0002';
  end if;
  if p_index is null or p_index < 0 or p_index > 15 or p_base64 is null
     or length(p_base64) > 4194304 then
    raise exception 'invalid chunk' using errcode = '22023';
  end if;
  if exists (select 1 from private.client_upload_chunks c where c.upload_id = p_id and c.idx = p_index) then
    raise exception 'chunk already sent' using errcode = '22023';
  end if;
  begin
    v_data := decode(p_base64, 'base64');
  exception when others then
    raise exception 'invalid chunk' using errcode = '22023';
  end;
  if length(v_data) = 0 or length(v_data) > 3145728 then
    raise exception 'invalid chunk' using errcode = '22023';
  end if;
  select coalesce(sum(length(c.data)), 0) into v_total from private.client_upload_chunks c
   where c.upload_id = p_id;
  if v_total + length(v_data) > v_size then
    raise exception 'invalid chunk' using errcode = '22023';
  end if;
  insert into private.client_upload_chunks (upload_id, idx, data) values (p_id, p_index, v_data);
end $$;

-- 3 ------------------------------------------------------------------------------------------
create or replace function public.client_upload_expire()
returns int language plpgsql volatile security definer set search_path = '' as $$
declare v_count int;
begin
  with expired as (
    update public.client_uploads cu
       set status = case when cu.status = 'awaiting_file' then 'expired' else 'failed' end,
           last_error = case when cu.status = 'awaiting_file' then cu.last_error else 'STALE' end,
           updated_at = now()
     where (cu.status = 'awaiting_file' and cu.created_at < now() - interval '1 hour')
        or (cu.status = 'pending' and cu.created_at < now() - interval '2 days')
    returning cu.id
  ), purged as (
    delete from private.client_upload_chunks c using expired e where c.upload_id = e.id
  )
  select count(*) into v_count from expired;
  return v_count;
end $$;

-- Dépôt de documents par le client, transmis à Clio Documents (ADR 0046).
--  1. public.client_uploads : un dépôt = une ligne. Lecture : le déposant (accès encore actif) et
--     l'équipe du dossier. Aucune écriture directe : uniquement par les fonctions ci-dessous.
--  2. private.client_upload_chunks : quarantaine courte du fichier, en morceaux de 3 Mo au plus
--     (limite d'une requête sur l'hébergeur). Jamais lisible par l'API ; effacée dès que le fichier
--     est transmis, refusé ou expiré.
--  3. client_upload_create / client_upload_put_chunk / client_upload_confirm : par le client
--     (accès « read_write », MFA), au plus 20 dépôts par heure.
--  4. client_upload_claim / client_upload_result / client_upload_expire : par le serveur (service_role,
--     usage permis : synchronisation), qui contrôle le type réel du fichier puis le dépose dans Clio.
-- PAS D'ANTIVIRUS pour l'instant (décision du responsable, ADR 0046) : scan_status = « not_scanned »,
-- le fichier arrive dans Clio nommé « NON ANALYSÉ – … ».

-- 1 ------------------------------------------------------------------------------------------
create table public.client_uploads (
  id               uuid primary key default gen_random_uuid(),
  matter_id        uuid not null references public.matters(id) on delete cascade,
  request_id       uuid references public.document_requests(id) on delete set null,
  uploaded_by      uuid not null references public.profiles(id) on delete cascade,
  file_name        text not null check (length(file_name) between 1 and 200),
  declared_type    text not null check (declared_type in (
                     'application/pdf', 'image/jpeg', 'image/png', 'image/heic',
                     'application/vnd.openxmlformats-officedocument.wordprocessingml.document')),
  size_bytes       bigint not null check (size_bytes > 0 and size_bytes <= 26214400),
  sha256           text check (sha256 is null or sha256 ~ '^[0-9a-f]{64}$'),
  scan_status      text not null default 'not_scanned' check (scan_status in ('not_scanned', 'clean', 'infected')),
  status           text not null default 'awaiting_file'
                     check (status in ('awaiting_file', 'pending', 'done', 'rejected', 'failed', 'expired')),
  clio_document_id text check (clio_document_id is null or clio_document_id ~ '^[0-9]{1,20}$'),
  attempts         int not null default 0 check (attempts >= 0),
  last_error       text check (last_error is null or last_error ~ '^[A-Z_]{2,40}$'),
  next_attempt_at  timestamptz not null default now(),
  deposited_at     timestamptz,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
create index client_uploads_todo_idx on public.client_uploads (next_attempt_at) where status = 'pending';
create index client_uploads_user_idx on public.client_uploads (uploaded_by, created_at desc);
create index client_uploads_matter_idx on public.client_uploads (matter_id);

alter table public.client_uploads enable row level security;
create policy client_uploads_select on public.client_uploads for select to authenticated
  using (
    (uploaded_by = auth.uid() and private.client_access_level(matter_id) is not null)
    or private.is_firm_admin()
    or private.is_on_matter_team(matter_id)
  );
revoke all on public.client_uploads from anon, authenticated;
-- Colonnes lisibles : jamais l'identifiant Clio ni l'empreinte (sélection explicite, ADR 0009).
grant select (id, matter_id, request_id, file_name, declared_type, size_bytes, scan_status, status,
              last_error, created_at, deposited_at)
  on public.client_uploads to authenticated;

-- 2 ------------------------------------------------------------------------------------------
create table private.client_upload_chunks (
  upload_id  uuid not null references public.client_uploads(id) on delete cascade,
  idx        int not null check (idx between 0 and 15),
  data       bytea not null check (length(data) between 1 and 3145728),
  primary key (upload_id, idx)
);
alter table private.client_upload_chunks enable row level security;

-- 3 ------------------------------------------------------------------------------------------
-- Préparation d'un dépôt. Erreurs : P0002 (dossier ou demande introuvable, même réponse que
-- « interdit »), 22023 (type ou taille refusé), 54000 (plus de 20 dépôts dans l'heure).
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
  -- Nom nettoyé : sans caractère de contrôle ni séparateur de chemin.
  v_name := left(btrim(regexp_replace(coalesce(p_file_name, ''), '[[:cntrl:]/\\]', '', 'g')), 200);
  if v_name = '' then
    raise exception 'invalid file' using errcode = '22023';
  end if;
  -- Verrou par client : deux préparations simultanées ne contournent pas la limite.
  perform pg_advisory_xact_lock(hashtextextended('client_upload:' || v_uid::text, 0));
  if (select count(*) from public.client_uploads cu
       where cu.uploaded_by = v_uid and cu.created_at > now() - interval '1 hour') >= 20 then
    raise exception 'rate limited' using errcode = '54000';
  end if;
  insert into public.client_uploads (matter_id, request_id, uploaded_by, file_name, declared_type, size_bytes)
  values (p_matter, p_request, v_uid, v_name, p_type, p_size)
  returning id into v_id;
  return v_id;
end $$;
revoke all on function public.client_upload_create(uuid, uuid, text, text, bigint) from public, anon;
grant execute on function public.client_upload_create(uuid, uuid, text, text, bigint) to authenticated;

-- Dépôt d'un morceau (base64) : seulement par le déposant, sur un dépôt récent en attente du fichier,
-- sans dépasser la taille annoncée. Un morceau renvoyé remplace le précédent.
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
  begin
    v_data := decode(p_base64, 'base64');
  exception when others then
    raise exception 'invalid chunk' using errcode = '22023';
  end;
  if length(v_data) = 0 or length(v_data) > 3145728 then
    raise exception 'invalid chunk' using errcode = '22023';
  end if;
  select coalesce(sum(length(c.data)), 0) into v_total from private.client_upload_chunks c
   where c.upload_id = p_id and c.idx <> p_index;
  if v_total + length(v_data) > v_size then
    raise exception 'invalid chunk' using errcode = '22023';
  end if;
  insert into private.client_upload_chunks (upload_id, idx, data) values (p_id, p_index, v_data)
  on conflict (upload_id, idx) do update set data = excluded.data;
end $$;
revoke all on function public.client_upload_put_chunk(uuid, int, text) from public, anon;
grant execute on function public.client_upload_put_chunk(uuid, int, text) to authenticated;

-- Le client confirme la fin de l'envoi : fichier complet (taille exacte, morceaux contigus) requis.
create or replace function public.client_upload_confirm(p_id uuid)
returns void language plpgsql volatile security definer set search_path = '' as $$
declare v_size bigint; v_total bigint; v_count int; v_max int;
begin
  select cu.size_bytes into v_size from public.client_uploads cu
   where cu.id = p_id and cu.uploaded_by = auth.uid() and cu.status = 'awaiting_file'
     and cu.created_at > now() - interval '1 hour'
     and private.client_access_level(cu.matter_id) = 'read_write'
   for update;
  if not found then
    raise exception 'not found' using errcode = 'P0002';
  end if;
  select coalesce(sum(length(c.data)), 0), count(*), coalesce(max(c.idx), -1)
    into v_total, v_count, v_max
    from private.client_upload_chunks c where c.upload_id = p_id;
  if v_total <> v_size or v_count <> v_max + 1 then
    raise exception 'incomplete' using errcode = '22023';
  end if;
  update public.client_uploads cu
     set status = 'pending', next_attempt_at = now(), updated_at = now()
   where cu.id = p_id;
end $$;
revoke all on function public.client_upload_confirm(uuid) from public, anon;
grant execute on function public.client_upload_confirm(uuid) to authenticated;

-- 4 ------------------------------------------------------------------------------------------
-- Serveur : dépôts à transmettre, un petit nombre à la fois (fichiers jusqu'à 25 Mo), avec le
-- fichier reconstitué. Délai croissant entre essais : 5, 20, 45, 80 minutes…
create or replace function public.client_upload_claim(p_limit int default 2)
returns table (id uuid, matter_id uuid, file_name text, declared_type text, size_bytes bigint,
               clio_matter_id text, file_base64 text)
language plpgsql volatile security definer set search_path = '' as $$
begin
  return query
  with todo as (
    select cu.id from public.client_uploads cu
     where cu.status = 'pending' and cu.next_attempt_at <= now()
     order by cu.next_attempt_at
     limit least(greatest(coalesce(p_limit, 2), 1), 5)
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
         (select encode(string_agg(ch.data, ''::bytea order by ch.idx), 'base64')
            from private.client_upload_chunks ch where ch.upload_id = c.id)
    from claimed c join public.matters m on m.id = c.matter_id;
end $$;

-- Résultat : « done » (transmis à Clio), « rejected » (fichier refusé, définitif) ou « retry ».
-- Le fichier est effacé dès qu'il est transmis ou refusé. Un dépôt transmis en réponse à une
-- demande la marque « reçue ».
create or replace function public.client_upload_result(p_id uuid, p_outcome text, p_clio_id text,
                                                       p_error text, p_sha256 text)
returns void language plpgsql volatile security definer set search_path = '' as $$
declare v public.client_uploads%rowtype; v_error text;
begin
  select * into v from public.client_uploads cu where cu.id = p_id for update;
  if not found or v.status <> 'pending' then
    return;
  end if;
  v_error := case when p_error ~ '^[A-Z_]{2,40}$' then p_error else 'UPSTREAM' end;
  if p_outcome = 'done' then
    update public.client_uploads cu
       set status = 'done', clio_document_id = case when p_clio_id ~ '^[0-9]{1,20}$' then p_clio_id end,
           sha256 = case when p_sha256 ~ '^[0-9a-f]{64}$' then p_sha256 end,
           last_error = null, deposited_at = now(), updated_at = now()
     where cu.id = p_id;
    delete from private.client_upload_chunks c where c.upload_id = p_id;
    if v.request_id is not null then
      update public.document_requests r set status = 'fulfilled', updated_at = now()
       where r.id = v.request_id and r.status in ('pending', 'overdue');
    end if;
    perform audit.record('document.uploaded', 'client_upload', v.id::text, v.matter_id,
                         jsonb_build_object('target', 'clio', 'scan', v.scan_status,
                                            'request_id', v.request_id),
                         v.uploaded_by);
  elsif p_outcome = 'rejected' then
    update public.client_uploads cu
       set status = 'rejected', last_error = v_error, updated_at = now()
     where cu.id = p_id;
    delete from private.client_upload_chunks c where c.upload_id = p_id;
    perform audit.record('document.upload_rejected', 'client_upload', v.id::text, v.matter_id,
                         jsonb_build_object('code', v_error), v.uploaded_by);
  else
    update public.client_uploads cu
       set status = case when cu.attempts >= 5 then 'failed' else 'pending' end,
           last_error = v_error, updated_at = now()
     where cu.id = p_id;
    if v.attempts >= 5 then
      delete from private.client_upload_chunks c where c.upload_id = p_id;
      perform audit.record('document.upload_failed', 'client_upload', v.id::text, v.matter_id,
                           jsonb_build_object('code', v_error), v.uploaded_by);
    end if;
  end if;
end $$;

-- Préparations jamais terminées (plus d'une heure) : « expirées », morceaux effacés.
create or replace function public.client_upload_expire()
returns int language plpgsql volatile security definer set search_path = '' as $$
declare v_count int;
begin
  with expired as (
    update public.client_uploads cu
       set status = 'expired', updated_at = now()
     where cu.status = 'awaiting_file' and cu.created_at < now() - interval '1 hour'
    returning cu.id
  ), purged as (
    delete from private.client_upload_chunks c using expired e where c.upload_id = e.id
  )
  select count(*) into v_count from expired;
  return v_count;
end $$;

revoke all on function public.client_upload_claim(int) from public, anon, authenticated;
revoke all on function public.client_upload_result(uuid, text, text, text, text) from public, anon, authenticated;
revoke all on function public.client_upload_expire() from public, anon, authenticated;
grant execute on function public.client_upload_claim(int) to service_role;
grant execute on function public.client_upload_result(uuid, text, text, text, text) to service_role;
grant execute on function public.client_upload_expire() to service_role;

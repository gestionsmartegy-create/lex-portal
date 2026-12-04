-- Dépôts des clients (ADR 0046) : numéro de confirmation et limite portée à 30 Mo.
--  1. Numéro « DEP-<année Halifax>-<6 chiffres> » attribué à l'insertion (séquence privée), unique,
--     lisible par le déposant et l'équipe (RLS existante). Il apparaît dans le portail, dans le nom du
--     fichier dans Clio et dans les e-mails de confirmation (sans nom de fichier ni dossier).
--  2. 30 Mo par fichier (au lieu de 25) ; 60 Mo en transit par client (deux fichiers), 300 Mo en tout.
-- Modifie la table et la fonction créées le 2026-11-30 (migrations 20261130120100 et 120200).

-- 1 ------------------------------------------------------------------------------------------
create sequence private.client_upload_number_seq;

alter table public.client_uploads
  add column confirmation_number text not null unique
    default ('DEP-' || to_char(now() at time zone 'America/Halifax', 'YYYY') || '-'
             || lpad(nextval('private.client_upload_number_seq')::text, 6, '0'))
    check (confirmation_number ~ '^DEP-[0-9]{4}-[0-9]{6,}$');

grant select (confirmation_number) on public.client_uploads to authenticated;

-- 2 ------------------------------------------------------------------------------------------
alter table public.client_uploads drop constraint client_uploads_size_bytes_check;
alter table public.client_uploads
  add constraint client_uploads_size_bytes_check check (size_bytes > 0 and size_bytes <= 31457280);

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
     or p_size is null or p_size <= 0 or p_size > 31457280 then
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
  -- Volume en transit (pas encore transmis ni effacé) : 60 Mo par client, 300 Mo en tout.
  if (select coalesce(sum(cu.size_bytes), 0) from public.client_uploads cu
       where cu.uploaded_by = v_uid and cu.status in ('awaiting_file', 'pending')) + p_size > 62914560
     or (select coalesce(sum(cu.size_bytes), 0) from public.client_uploads cu
          where cu.status in ('awaiting_file', 'pending')) + p_size > 314572800 then
    raise exception 'rate limited' using errcode = '54000';
  end if;
  insert into public.client_uploads (matter_id, request_id, uploaded_by, file_name, declared_type, size_bytes)
  values (p_matter, p_request, v_uid, v_name, p_type, p_size)
  returning id into v_id;
  return v_id;
end $$;

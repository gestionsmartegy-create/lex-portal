-- Dépôts des clients (ADR 0046) : historique côté cabinet, avec l'emplacement dans Clio.
--  1. client_uploads.clio_file_name : nom exact du fichier rangé dans Clio (« NON ANALYSÉ – DEP-… – nom.pdf »),
--     écrit par le traitement (service_role). Pas de droit de lecture pour les rôles de l'API : le client
--     ne voit ni l'identifiant ni le nom Clio (le client n'a pas accès à Clio).
--  2. staff_client_uploads(dossier) : historique complet des dépôts d'un dossier pour l'équipe du dossier ou
--     un firm_admin (session Microsoft exigée par is_on_matter_team / is_firm_admin), avec l'emplacement Clio
--     et le nom du déposant. Même réponse « introuvable » pour un dossier inexistant ou interdit.

-- 1 ------------------------------------------------------------------------------------------
alter table public.client_uploads
  add column clio_file_name text check (clio_file_name is null or length(clio_file_name) between 1 and 300);

-- 2 ------------------------------------------------------------------------------------------
create or replace function public.staff_client_uploads(p_matter uuid)
returns table (id uuid, confirmation_number text, file_name text, declared_type text, size_bytes bigint,
               status text, last_error text, created_at timestamptz, deposited_at timestamptz,
               clio_document_id text, clio_file_name text, uploader_name text, request_title text)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not (private.is_firm_admin() or private.is_on_matter_team(p_matter)) then
    raise exception 'not found' using errcode = 'P0002';
  end if;
  return query
  select cu.id, cu.confirmation_number, cu.file_name, cu.declared_type, cu.size_bytes, cu.status, cu.last_error,
         cu.created_at, cu.deposited_at, cu.clio_document_id, cu.clio_file_name,
         nullif(btrim(coalesce(p.first_name, '') || ' ' || coalesce(p.last_name, '')), ''),
         r.title
    from public.client_uploads cu
    left join public.profiles p on p.id = cu.uploaded_by
    left join public.document_requests r on r.id = cu.request_id
   where cu.matter_id = p_matter
   order by cu.created_at desc
   limit 200;
end $$;
revoke all on function public.staff_client_uploads(uuid) from public, anon;
grant execute on function public.staff_client_uploads(uuid) to authenticated;

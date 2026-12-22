-- Dépôts client (ADR 0046) : un dépôt en attente reste déclaré « non transmis » après 2 jours, comme
-- avant l'incident du 2026-12-22 (décision du responsable du projet, même jour : les fichiers non
-- analysés ne restent pas plus longtemps dans le portail). La migration 20261222120000 avait porté ce
-- délai à 7 jours ; seul le délai change. Le dépôt est toujours renvoyé au serveur, qui prévient la
-- cliente et l'avocat, et le passage « non transmis » est journalisé.
create or replace function public.client_upload_expire()
returns table (id uuid, outcome text)
language plpgsql volatile security definer set search_path = '' as $$
declare r record;
begin
  for r in
    update public.client_uploads cu
       set status = case when cu.status = 'awaiting_file' then 'expired' else 'failed' end,
           last_error = case when cu.status = 'awaiting_file' then cu.last_error else 'STALE' end,
           updated_at = now()
     where (cu.status = 'awaiting_file' and cu.created_at < now() - interval '1 hour')
        or (cu.status = 'pending' and cu.created_at < now() - interval '2 days'
            -- Jamais un dépôt réservé il y a moins de 10 minutes : son envoi à Clio peut être en cours.
            and cu.updated_at < now() - interval '10 minutes')
    returning cu.id, cu.status, cu.matter_id, cu.uploaded_by, cu.last_error
  loop
    delete from private.client_upload_chunks c where c.upload_id = r.id;
    if r.status = 'failed' then
      perform audit.record('document.upload_failed', 'client_upload', r.id::text, r.matter_id,
                           jsonb_build_object('code', r.last_error), r.uploaded_by);
    end if;
    id := r.id;
    outcome := r.status;
    return next;
  end loop;
end $$;

-- Nom du client sur le dossier (copie de Clio, comme responsible_name) : sert à retrouver un dossier
-- plus vite dans la vue « Dossiers » (Matters) et dans l'écran des invitations.
-- Rempli par la synchronisation Clio (client{id,name}, déjà demandé dans MATTER_FIELDS).
-- Les dossiers existants sont remplis à la prochaine synchronisation ; d'ici là, la colonne reste vide.
alter table public.matters add column client_name text
  check (client_name is null or (length(btrim(client_name)) between 1 and 200 and client_name !~ '[[:cntrl:]]'));

-- Lecture par colonne (ADR 0009) : la lecture de matters est accordée colonne par colonne.
-- La RLS reste le filtre : un client ne lit que ses propres dossiers.
grant select (client_name) on public.matters to authenticated;

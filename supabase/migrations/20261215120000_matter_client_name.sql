-- Nom du client d'un dossier, dénormalisé depuis Clio (comme responsible_name).
-- Sert à retrouver un dossier par son client dans l'espace cabinet (liste des dossiers, invitations).
-- Écrit par la synchronisation (champ `client{name}` du dossier Clio, déjà lu, « Confirmé »).
-- La lecture suit la RLS existante de matters : le personnel de l'équipe et les firm_admin,
-- et le client qui a accès au dossier (c'est son propre nom ou celui de son organisation).
alter table public.matters
  add column client_name text check (client_name is null or length(client_name) <= 300);

-- La lecture de matters est accordée colonne par colonne (ADR 0009).
grant select (client_name) on public.matters to authenticated;

comment on column public.matters.client_name is
  'Nom du client dans Clio (dénormalisé par la synchronisation ; null si absent ou masqué).';

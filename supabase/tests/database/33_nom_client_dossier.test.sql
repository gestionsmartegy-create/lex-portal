-- Nom du client d'un dossier, venu de Clio (lisible selon la RLS de matters).
begin;
\ir _fixture.psql
select plan(9);

update public.matters set client_name = 'John Doe' where id = '10000000-0000-0000-0000-000000000001';
update public.matters set client_name = 'Acme Ltd' where id = '10000000-0000-0000-0000-000000000002';

select has_column('public', 'matters', 'client_name', 'colonne client_name présente');
select throws_ok($$ update public.matters set client_name = repeat('x', 301)
  where id = '10000000-0000-0000-0000-000000000001' $$, '23514', null, 'nom de plus de 300 caractères refusé');

-- Client 1 : lit le nom de son dossier, ne voit pas l'autre.
select tests.authenticate_as('00000000-0000-0000-0000-000000000001', 'aal2');
select is((select client_name from public.matters where id = '10000000-0000-0000-0000-000000000001'),
  'John Doe', 'client : nom du client de son dossier lisible');
select is((select count(*)::int from public.matters where client_name = 'Acme Ltd'), 0,
  'client : nom du client d''un autre dossier invisible');
select tests.clear_authentication();

-- Personnel de l'équipe : lit le nom ; firm_admin : lit tous les noms.
select tests.authenticate_as('00000000-0000-0000-0000-00000000000b', 'aal1', 'oauth');
select is((select client_name from public.matters where id = '10000000-0000-0000-0000-000000000001'),
  'John Doe', 'équipe du dossier : nom du client lisible');
select tests.clear_authentication();
-- Personnel hors de l'équipe : rien ; personnel connecté par mot de passe (sans Microsoft) : rien (ADR 0009).
select tests.authenticate_as('00000000-0000-0000-0000-00000000000c', 'aal1', 'oauth');
select is((select count(*)::int from public.matters where client_name = 'John Doe'), 0,
  'personnel hors de l''équipe : nom du client invisible');
select tests.clear_authentication();
select tests.authenticate_as('00000000-0000-0000-0000-00000000000b', 'aal2');
select is((select count(*)::int from public.matters where client_name is not null), 0,
  'personnel sans connexion Microsoft : aucun nom de client lisible');
select tests.clear_authentication();
select tests.authenticate_as('00000000-0000-0000-0000-00000000000a', 'aal1', 'oauth');
select is((select count(*)::int from public.matters where client_name is not null), 2,
  'firm_admin : noms des clients de tous les dossiers lisibles');
select tests.clear_authentication();

-- Anonyme : rien.
set local role anon;
select throws_ok($$ select client_name from public.matters $$, '42501', null, 'anonyme : aucune lecture');
reset role;

select * from finish();
rollback;

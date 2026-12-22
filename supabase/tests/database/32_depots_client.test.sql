-- Dépôt de documents par le client vers Clio (ADR 0046).
begin;
\ir _fixture.psql
select plan(64);

-- Une demande de document pour John (client 1, dossier 1, accès read_write), par l'équipe.
select tests.authenticate_as('00000000-0000-0000-0000-00000000000b', 'aal1', 'oauth');
insert into public.document_requests (id, matter_id, requested_from, title)
values ('d5000000-0000-0000-0000-0000000000a1', '10000000-0000-0000-0000-000000000001',
        '00000000-0000-0000-0000-000000000001', 'Passeport');
select tests.clear_authentication();

-- Client 1 : préparation, nom nettoyé.
select tests.authenticate_as('00000000-0000-0000-0000-000000000001', 'aal2');
select set_config('tests.up1', public.client_upload_create(
  '10000000-0000-0000-0000-000000000001', 'd5000000-0000-0000-0000-0000000000a1',
  E'../pass\nport.pdf', 'application/pdf', 6)::text, true);
select is((select file_name from public.client_uploads where id = current_setting('tests.up1')::uuid),
  '..passport.pdf', 'nom nettoyé : ni séparateur ni caractère de contrôle');
select is((select status from public.client_uploads where id = current_setting('tests.up1')::uuid),
  'awaiting_file', 'préparé : en attente du fichier');
select matches((select confirmation_number from public.client_uploads where id = current_setting('tests.up1')::uuid),
  '^DEP-[0-9]{4}-[0-9]{6}$', 'numéro de confirmation lisible par le déposant, au format DEP-AAAA-000000');
select throws_ok($$ select clio_document_id from public.client_uploads $$, '42501', null,
  'client : l''identifiant Clio n''est pas lisible');
select throws_ok($$ select 1 from private.client_upload_chunks $$, '42501', null,
  'client : les morceaux du fichier ne sont pas lisibles');
-- Refus à la préparation : type, taille, nom, dossier d'un autre, demande inconnue.
select throws_ok($$ select public.client_upload_create('10000000-0000-0000-0000-000000000001', null,
  'a.exe', 'application/x-msdownload', 10) $$, '22023', null, 'type refusé');
select throws_ok($$ select public.client_upload_create('10000000-0000-0000-0000-000000000001', null,
  'a.pdf', 'application/pdf', 31457281) $$, '22023', null, 'plus de 30 Mo refusé');
select throws_ok($$ select public.client_upload_create('10000000-0000-0000-0000-000000000001', null,
  E'\n', 'application/pdf', 10) $$, '22023', null, 'nom vide refusé');
select throws_ok($$ select public.client_upload_create('10000000-0000-0000-0000-000000000002', null,
  'a.pdf', 'application/pdf', 10) $$, 'P0002', null, 'dossier d''un autre client : introuvable');
select throws_ok($$ select public.client_upload_create('10000000-0000-0000-0000-000000000001',
  gen_random_uuid(), 'a.pdf', 'application/pdf', 10) $$, 'P0002', null, 'demande inconnue : introuvable');
-- Écriture directe interdite.
select throws_ok($$ insert into public.client_uploads (matter_id, uploaded_by, file_name, declared_type,
  size_bytes) values ('10000000-0000-0000-0000-000000000001',
  '00000000-0000-0000-0000-000000000001', 'x.pdf', 'application/pdf', 1) $$, '42501', null,
  'client : pas d''insertion directe');
select throws_ok($$ update public.client_uploads set status = 'done' $$, '42501', null,
  'client : pas de changement d''état direct');
select throws_ok($$ select * from public.client_upload_claim(5) $$, '42501', null, 'client : pas de réservation');
select throws_ok(format('select public.client_upload_chunk(%L, 0)', current_setting('tests.up1')), '42501', null,
  'client : ne lit pas les morceaux');
-- Morceaux : incomplet refusé, dépassement refusé, puis complet.
select throws_ok(format('select public.client_upload_confirm(%L)', current_setting('tests.up1')),
  '22023', null, 'fichier incomplet : confirmation refusée');
select throws_ok(format('select public.client_upload_put_chunk(%L, 0, %L)', current_setting('tests.up1'),
  encode('%PDF-1.4'::bytea, 'base64')), '22023', null, 'morceau plus grand que la taille annoncée : refusé');
select throws_ok(format('select public.client_upload_put_chunk(%L, 0, %L)', current_setting('tests.up1'),
  'pas du base64 !'), '22023', null, 'morceau illisible : refusé');
select lives_ok(format('select public.client_upload_put_chunk(%L, 0, %L)', current_setting('tests.up1'),
  encode('%PDF-1'::bytea, 'base64')), 'client : envoie son fichier');
select lives_ok(format('select public.client_upload_confirm(%L)', current_setting('tests.up1')),
  'client : confirme son envoi');
select is((select status from public.client_uploads where id = current_setting('tests.up1')::uuid),
  'pending', 'confirmé : à transmettre');
select throws_ok(format('select public.client_upload_put_chunk(%L, 1, %L)', current_setting('tests.up1'),
  encode('x'::bytea, 'base64')), 'P0002', null, 'après confirmation : plus de morceau');
select tests.clear_authentication();

-- Client 1 sans MFA : rien.
select tests.authenticate_as('00000000-0000-0000-0000-000000000001', 'aal1');
select throws_ok($$ select public.client_upload_create('10000000-0000-0000-0000-000000000001', null,
  'a.pdf', 'application/pdf', 10) $$, 'P0002', null, 'client sans MFA : introuvable');
select is((select count(*)::int from public.client_uploads), 0, 'client sans MFA : aucun dépôt visible');
select tests.clear_authentication();

-- Client 2 : accès « read » seulement, et ne voit pas les dépôts de John ni n'y écrit.
select tests.authenticate_as('00000000-0000-0000-0000-000000000002', 'aal2');
select throws_ok($$ select public.client_upload_create('10000000-0000-0000-0000-000000000002', null,
  'a.pdf', 'application/pdf', 10) $$, 'P0002', null, 'accès en lecture seule : pas de dépôt');
select is((select count(*)::int from public.client_uploads), 0, 'autre client : aucun dépôt visible');
select tests.clear_authentication();

-- Personnel : l'équipe voit le dépôt, hors équipe non ; personne ne dépose à la place du client.
select tests.authenticate_as('00000000-0000-0000-0000-00000000000b', 'aal1', 'oauth');
select is((select count(*)::int from public.client_uploads), 1, 'équipe : voit le dépôt');
select throws_ok($$ select public.client_upload_create('10000000-0000-0000-0000-000000000001', null,
  'a.pdf', 'application/pdf', 10) $$, 'P0002', null, 'personnel : ne dépose pas à la place du client');
select tests.clear_authentication();
select tests.authenticate_as('00000000-0000-0000-0000-00000000000c', 'aal1', 'oauth');
select is((select count(*)::int from public.client_uploads), 0, 'hors équipe : aucun dépôt visible');
select tests.clear_authentication();

-- Serveur : réservation avec le fichier reconstitué, transmission, demande reçue, journal.
set local role service_role;
select is((select chunk_indexes from public.client_upload_claim(2)), '{0}'::int[],
  'serveur : dépôt réservé, liste des morceaux (sans le fichier)');
select is(convert_from(decode(public.client_upload_chunk(current_setting('tests.up1')::uuid, 0), 'base64'), 'UTF8'),
  '%PDF-1', 'serveur : morceau lu à part (3 Mo au plus, sous la limite de 8 s)');
select is((select count(*)::int from public.client_upload_claim(2)), 0, 'déjà réservé : pas de double envoi');
select public.client_upload_result(current_setting('tests.up1')::uuid, 'done', '4242', null, repeat('a', 64));
select is((select status || '/' || clio_document_id from public.client_uploads
            where id = current_setting('tests.up1')::uuid), 'done/4242', 'transmis à Clio');
select is((select status::text from public.document_requests where id = 'd5000000-0000-0000-0000-0000000000a1'),
  'fulfilled', 'la demande est marquée reçue');
select is(public.client_upload_chunk(current_setting('tests.up1')::uuid, 0), null,
  'dépôt transmis : plus aucun morceau lisible');
reset role;
select is((select count(*)::int from private.client_upload_chunks
            where upload_id = current_setting('tests.up1')::uuid), 0, 'fichier effacé après transmission');
select ok(exists (select 1 from audit.events where action = 'document.uploaded'
                   and actor_id = '00000000-0000-0000-0000-000000000001'), 'dépôt journalisé au nom du client');

-- Nom : inversion d'affichage retirée ; un morceau ne se réécrit pas ; volume en transit plafonné.
select tests.authenticate_as('00000000-0000-0000-0000-000000000001', 'aal2');
select set_config('tests.up2', public.client_upload_create('10000000-0000-0000-0000-000000000001', null,
  E'facture‮fdp.exe', 'application/pdf', 6)::text, true);
select is((select file_name from public.client_uploads where id = current_setting('tests.up2')::uuid),
  'facturefdp.exe', 'caractère d''inversion d''affichage retiré du nom');
select isnt((select confirmation_number from public.client_uploads where id = current_setting('tests.up2')::uuid),
  (select confirmation_number from public.client_uploads where id = current_setting('tests.up1')::uuid),
  'chaque dépôt a son propre numéro');
select lives_ok(format('select public.client_upload_put_chunk(%L, 0, %L)', current_setting('tests.up2'),
  encode('%PDF-1'::bytea, 'base64')), 'morceau envoyé');
select throws_ok(format('select public.client_upload_put_chunk(%L, 0, %L)', current_setting('tests.up2'),
  encode('%PDF-2'::bytea, 'base64')), '22023', null, 'morceau déjà envoyé : pas de réécriture');
select lives_ok(format('select public.client_upload_confirm(%L)', current_setting('tests.up2')), 'confirmé');
select public.client_upload_create('10000000-0000-0000-0000-000000000001', null, 'gros1.pdf',
  'application/pdf', 31457280);
select throws_ok($$ select public.client_upload_create('10000000-0000-0000-0000-000000000001', null,
  'gros2.pdf', 'application/pdf', 31457280) $$, '54000', null, 'plus de 60 Mo en transit : refusé');
select set_config('tests.up4', public.client_upload_create('10000000-0000-0000-0000-000000000001', null,
  'vieux.pdf', 'application/pdf', 6)::text, true);
select lives_ok(format('select public.client_upload_put_chunk(%L, 0, %L)', current_setting('tests.up4'),
  encode('%PDF-1'::bytea, 'base64')), 'morceau du dépôt ancien envoyé');
select lives_ok(format('select public.client_upload_confirm(%L)', current_setting('tests.up4')),
  'dépôt ancien confirmé');
select tests.clear_authentication();

-- Refus définitif : fichier effacé.
update public.client_uploads set next_attempt_at = now() + interval '1 day'
 where id = current_setting('tests.up4')::uuid;
set local role service_role;
select is((select count(*)::int from public.client_upload_claim(2)), 1, 'serveur : réserve le dépôt suivant');
select public.client_upload_result(current_setting('tests.up2')::uuid, 'rejected', null, 'TYPE_NOT_ALLOWED', null);
reset role;
select is((select status || '/' || last_error from public.client_uploads
            where id = current_setting('tests.up2')::uuid), 'rejected/TYPE_NOT_ALLOWED', 'refus définitif');
select is((select count(*)::int from private.client_upload_chunks
            where upload_id = current_setting('tests.up2')::uuid), 0, 'fichier effacé après refus');

-- Expiration : préparation abandonnée (1 h) et dépôt jamais transmis (2 jours, décision du
-- 2026-12-22), fichiers effacés ; jamais un dépôt réservé depuis moins de 10 minutes (envoi en cours).
update public.client_uploads set created_at = now() - interval '3 days'
 where file_name = 'gros1.pdf' or id = current_setting('tests.up4')::uuid;
set local role service_role;
select is((select array_agg(outcome) from public.client_upload_expire()), '{expired}'::text[],
  'réservé il y a moins de 10 min : pas expiré (envoi peut-être en cours)');
reset role;
update public.client_uploads set updated_at = now() - interval '1 hour'
 where id = current_setting('tests.up4')::uuid;
set local role service_role;
select is((select id::text || '/' || outcome from public.client_upload_expire()),
  current_setting('tests.up4') || '/failed', 'après 2 jours : dépôt renvoyé au serveur pour prévenir');
reset role;
select ok(exists (select 1 from audit.events where action = 'document.upload_failed'
                   and resource_id = current_setting('tests.up4')), 'non transmis : journalisé');
select is((select status from public.client_uploads where file_name = 'gros1.pdf'), 'expired',
  'préparation abandonnée : expirée');
select is((select status || '/' || last_error from public.client_uploads
            where id = current_setting('tests.up4')::uuid), 'failed/STALE', 'jamais transmis : non transmis');
select is((select count(*)::int from private.client_upload_chunks
            where upload_id = current_setting('tests.up4')::uuid), 0, 'fichier effacé après expiration');

-- Droits : fonctions du serveur jamais appelables par l'API (incident du 2026-12-22).
select ok(not has_function_privilege('anon', 'public.client_upload_expire()', 'execute'), 'anon : pas d''expiration');
select ok(not has_function_privilege('authenticated', 'public.client_upload_expire()', 'execute'),
  'authenticated : pas d''expiration');
select ok(not has_function_privilege('anon', 'public.client_upload_chunk(uuid, int)', 'execute'),
  'anon : pas de lecture des morceaux');
select ok(not has_function_privilege('authenticated', 'public.client_upload_chunk(uuid, int)', 'execute'),
  'authenticated : pas de lecture des morceaux');

-- Limite : 20 préparations par heure (2 déjà faites dans l'heure : up1, up2).
select tests.authenticate_as('00000000-0000-0000-0000-000000000001', 'aal2');
select public.client_upload_create('10000000-0000-0000-0000-000000000001', null, 'f' || g || '.pdf',
  'application/pdf', 10) from generate_series(1, 18) g;
select throws_ok($$ select public.client_upload_create('10000000-0000-0000-0000-000000000001', null,
  'trop.pdf', 'application/pdf', 10) $$, '54000', null, 'vingt-et-unième dépôt dans l''heure : refusé');
select tests.clear_authentication();

-- Historique côté cabinet (emplacement Clio) : équipe et admin seulement ; le client ne voit pas Clio.
update public.client_uploads set clio_file_name = 'NON ANALYSÉ – x.pdf' where id = current_setting('tests.up1')::uuid;
select tests.authenticate_as('00000000-0000-0000-0000-00000000000b', 'aal1', 'oauth');
select is((select clio_document_id || '|' || clio_file_name from public.staff_client_uploads('10000000-0000-0000-0000-000000000001')
            where id = current_setting('tests.up1')::uuid), '4242|NON ANALYSÉ – x.pdf', 'équipe : historique avec l''emplacement Clio');
select ok((select count(*) from public.staff_client_uploads('10000000-0000-0000-0000-000000000001')) >= 3,
  'équipe : historique complet (transmis, refusés, expirés)');
select tests.clear_authentication();
select tests.authenticate_as('00000000-0000-0000-0000-00000000000c', 'aal1', 'oauth');
select throws_ok($$ select * from public.staff_client_uploads('10000000-0000-0000-0000-000000000001') $$, 'P0002', null,
  'hors équipe : introuvable');
select tests.clear_authentication();
select tests.authenticate_as('00000000-0000-0000-0000-00000000000b', 'aal2');
select throws_ok($$ select * from public.staff_client_uploads('10000000-0000-0000-0000-000000000001') $$, 'P0002', null,
  'équipe sans connexion Microsoft : introuvable');
select tests.clear_authentication();
select tests.authenticate_as('00000000-0000-0000-0000-000000000001', 'aal2');
select throws_ok($$ select * from public.staff_client_uploads('10000000-0000-0000-0000-000000000001') $$, 'P0002', null,
  'client : pas d''accès à l''historique du cabinet');
select throws_ok($$ select clio_file_name from public.client_uploads $$, '42501', null,
  'client : le nom Clio n''est pas lisible');
select tests.clear_authentication();

select * from finish();
rollback;

# ADR 0046 — Dépôt de documents par le client vers Clio, sans antivirus pour l'instant

- **Statut** : accepté, **temporaire** (2026-11-30, responsable du projet). À revoir avant le lancement officiel.
- **Contexte** : le client lisait « le dépôt de documents sera bientôt disponible ». Le responsable veut que le cabinet voie le dépôt fonctionner **tout de suite**, avec Clio Documents comme destination (le dépôt dans Clio fonctionne déjà pour les contrats, ADR 0038 et 0045). `docs/security.md` exige un antivirus avant tout stockage définitif. Le choix du fournisseur est une question ouverte du cabinet (`docs/open-questions.md`) :
  - AWS GuardDuty (Montréal) ;
  - Scanii (Montréal) ;
  - ClamAV sur le serveur Hostinger, situé à Boston et donc écarté, puisque les fichiers sortiraient du Canada.

  Le dépôt client faisait partie de la Phase 3, qui n'est pas commencée.

## Décision
| # | Sujet | Décision |
|---|---|---|
| 1 | Destination | Le fichier est déposé dans le **dossier Clio** du client (`uploadDocument`, flux confirmé de l'ADR 0038). Le type de contenu accepté passe du seul PDF aux cinq types permis. |
| 2 | Écart accepté | **Aucun antivirus** pour l'instant (`MalwareScanner` → `NoMalwareScanner`, qui répond « not_scanned » et ne déclare jamais un fichier sain). Le fichier arrive dans Clio nommé **« NON ANALYSÉ – <nom> »** : le nom est le seul champ de document confirmé (AGENTS.md §2.6). |
| 3 | Protections | Types permis : PDF, JPG, PNG, HEIC, Word (.docx). **Type réel lu dans les premiers octets** dans le navigateur, puis de nouveau sur le serveur : `%PDF-` exigé en tout début de fichier, donc un exécutable renommé ou une page HTML est refusé. **Le nom envoyé à Clio prend l'extension du type réel** : l'extension choisie par le client n'est jamais gardée, et `facture.exe` devient `facture.pdf`. Les caractères de contrôle et de mise en forme Unicode, dont l'inversion d'affichage U+202E, sont retirés. Word **avec macros** refusé (`vbaProject.bin`, type « macroEnabled »). Taille maximale de 30 Mo (25 Mo à l'origine, portée à 30 Mo le 2026-12-04 à la demande du responsable du projet). **20 dépôts par heure** par client, limite appliquée en base. Volume **en transit** plafonné à **60 Mo par client** (50 Mo à l'origine) et **300 Mo pour tout le portail** (migration `20261130120200_client_uploads_limits.sql`). Un morceau ne se réécrit pas. Nom nettoyé (sans séparateur de chemin ni caractère de contrôle). |
| 4 | Droits | Client seulement, avec un accès **`read_write`** au dossier et la MFA (`client_access_level`). Une demande de document doit être la sienne, dans ce dossier. Le personnel ne dépose pas à la place du client. Même 404 pour « inexistant » et « interdit ». |
| 5 | Transport | Le fichier est envoyé au **portail** en morceaux de 3 Mo, sous la limite d'environ 4,5 Mo d'une requête chez l'hébergeur, sans toucher à `next.config.ts`. Les morceaux sont gardés brièvement dans `private.client_upload_chunks` (jamais lisible par l'API) et effacés dès que le fichier est transmis, refusé, en échec définitif ou expiré (1 h). Le stockage Supabase n'est pas utilisé : il est désactivé en local et son réglage (`supabase/config.toml`) est réservé au responsable technique. La route `PUT /api/documents/uploads/[id]/[index]` exige une session client, la même origine (hôte public, y compris derrière un proxy) et un `Content-Length`. Le corps est lu en s'arrêtant à 3 Mo. Un dépôt jamais transmis est effacé et marqué « Non transmis » (`STALE`) au bout de 2 jours ; la cliente et l'avocat en sont alors prévenus (incident du 2026-12-22, voir plus bas). |
| 6 | Traitement | Confirmation → `after()` (comme l'ADR 0045) → `pushPendingClientUploads` : réservation `for update skip locked`, contrôles, envoi à Clio, empreinte sha256, résultat. Le planificateur reprend les échecs (délai croissant, 5 essais) et fait expirer les préparations abandonnées. `service_role` sert uniquement à ce traitement (synchronisation, usage permis par AGENTS.md §6). |
| 7 | Simulateur | Tant que `INTEGRATION_MODE_CLIO_DOCUMENTS` n'est pas `live`, rien n'est réservé ni transmis : le dépôt reste « en attente de transmission », jamais faussement « transmis » (§2.7). |
| 8 | Demande | Un dépôt transmis en réponse à une demande de document la marque **reçue** (`fulfilled`). |
| 9 | Journal | `document.uploaded`, `document.upload_rejected`, `document.upload_failed` dans `audit.events`, au nom du client, avec des identifiants seulement. Aucun nom de fichier dans les journaux serveur. |

## Conséquences
- Migration `20261130120100_client_uploads.sql` (table `public.client_uploads` + RLS + `GRANT` par colonne, `private.client_upload_chunks`, fonctions `client_upload_*`). Tests pgTAP : `32_depots_client.test.sql`.
- Code :
  - `lib/file-signature.ts` ;
  - `server/providers/malware/` ;
  - `server/services/client-uploads.ts` ;
  - `server/actions/portal.ts` ;
  - `app/api/documents/uploads/[uploadId]/[index]/route.ts` ;
  - `components/portal/upload-document.tsx` ;
  - `app/[locale]/portal/documents/page.tsx` ;
  - `app/api/cron/sync/route.ts`.
- Tests : `tests/unit/file-signature.test.ts`, `tests/unit/client-uploads.test.ts`, `tests/e2e/client-uploads.spec.ts`.
- **Risque accepté** : un fichier piégé d'un type permis (PDF ou image malveillants, Word sans macros mais exploitant une faille) peut arriver dans Clio. Les contrôles de type le réduisent sans l'éliminer. Ne sont **pas** détectés : un `.docx` qui charge un modèle distant (`TargetMode="External"`), des objets OLE intégrés, ou une archive Word qui contient d'autres fichiers. Leur détection demande de décompresser l'archive, donc un antivirus. Le nom « NON ANALYSÉ » prévient l'avocat avant l'ouverture.
- **Données** : les fichiers transitent par Supabase Canada (ca-central-1) puis Clio (région CA). Ils ne quittent pas le Canada.
- **Base** : des fichiers jusqu'à 30 Mo transitent brièvement par la base. La séquence des numéros (`private.client_upload_number_seq`) n'est utilisable que par la fonction de préparation : un script qui insère directement dans `client_uploads` doit passer par elle. La base gratuite (500 Mo) suffit pour la phase de test. Le passage au plan Pro est déjà prévu.
- **Limite de débit de la route** : la base limite déjà les préparations, le volume et les réécritures. Une règle dans `server/security/rate-limit.ts` est réservée au responsable technique, et elle lui est proposée dans la demande de fusion.
- **Pas de notification** à l'avocat dans cette version : le fichier est dans Clio.

## Pour en sortir (avant le lancement officiel)
1. Le cabinet choisit l'antivirus (GuardDuty ou Scanii, au Canada) et l'accepte comme sous-traitant (Loi 25).
2. Écrire `server/providers/malware/<fournisseur>.ts`, enregistrer le verdict dans `client_uploads.scan_status` (nouvelle migration : paramètre de `client_upload_result`) et le brancher dans `getMalwareScanner()`. Un fichier « infected » est refusé (`INFECTED`). Un fichier « clean » part dans Clio sans le préfixe.
3. Passer cet ADR à « remplacé ».

## Confirmation (2026-12-04, migration `20261204120000_client_upload_confirmation.sql`)
| Sujet | Décision |
|---|---|
| Numéro | `DEP-<année Halifax>-<6 chiffres>`, attribué à l'insertion par une séquence privée, unique. Il est visible par le déposant et l'équipe (RLS existante, colonne ouverte en lecture), affiché après l'envoi et dans « Mes dépôts », et ajouté au nom dans Clio : `NON ANALYSÉ – DEP-2026-000123 – nom.pdf`. |
| Reçu | Une fois le fichier dans Clio, la cliente reçoit une notification dans le portail (`document_received`) et un e-mail. L'avocat **responsable** du dossier reçoit un e-mail ; sans responsable, c'est l'équipe ; sans équipe, les `firm_admin`. |
| Refusé | La cliente reçoit une notification urgente et un e-mail avec la **raison** (type non accepté, macros Word, fichier incomplet, antivirus) et les consignes (types, 30 Mo). L'avocat n'est pas prévenu, puisque rien n'arrive dans Clio. |
| Contenu des e-mails | Le **numéro de confirmation** et un lien, jamais le nom du fichier ni le dossier : même règle que les autres e-mails du portail. **Exception (décision du responsable du projet, 2026-12-17)** : l'e-mail au **cabinet** donne le prénom et le nom de la personne qui a déposé (profil du portail), dans le texte seulement, pas dans l'objet. Le nom est nettoyé (caractères de contrôle retirés, 120 caractères au plus) et échappé dans le HTML ; sans nom au profil, l'e-mail dit « Un client ». L'e-mail à la cliente ne change pas. Risque accepté : le nom d'un client du cabinet se trouve dans la messagerie Microsoft 365 du cabinet, et un transfert par erreur le révélerait. Le nom vient du profil, modifiable par la cliente : pour qu'elle ne puisse pas y glisser une adresse web, le prénom et le nom n'acceptent que des **lettres**, espaces, traits d'union, apostrophes et points en fin de mot (`lib/person-name.ts`, formulaire du profil, même décision). Un nom hors de ce format (modifié directement par l'API ou antérieur à la règle) n'est pas repris : l'e-mail dit « Un client ». |
| Garde-fous | Les e-mails ne partent qu'aux comptes actifs, en respectant la préférence « recevoir des e-mails ». La cliente doit avoir encore accès au dossier. Un seul e-mail par dépôt et par destinataire (règle de débit existante). Un échec d'avis n'annule jamais le dépôt. `service_role` sert aux notifications (usage permis). |
| Limites | 30 Mo par fichier (demande du responsable du projet, 2026-12-04), 60 Mo en attente par client, 300 Mo en tout. |
| Volume d'e-mails | Au plus un e-mail de dépôt par avocat toutes les 15 minutes (les dépôts suivants sont dans Clio), et une seule notification par dépôt pour la cliente, même si deux passages enregistrent le résultat. |
| Numéro | La séquence est commune au portail : deux numéros reçus par un même client laissent deviner le nombre de dépôts reçus par le cabinet entre les deux. Aucune donnée d'un autre client n'est exposée. Point signalé au responsable technique. |

## Historique (2026-12-07, migration `20261207120000_client_upload_history.sql`)
Retour de l'avocat en préprod : il ne voyait ni les dépôts ni leur numéro dans le portail, et côté client le numéro disparaissait (la demande passait à « Reçu » en quelques secondes, emportant le message).
| Sujet | Décision |
|---|---|
| Cabinet | Onglet Documents du dossier : bloc « Documents déposés par le client », **historique complet** (200 derniers). Chaque ligne affiche le numéro, le fichier, le déposant, la date, la demande d'origine, l'état et l'emplacement dans Clio (nom exact du fichier rangé), avec le bouton « Ouvrir le dossier dans Clio ». Le bouton ouvre le dossier et non le document, car le format d'un lien vers un document n'est pas confirmé (AGENTS.md §2.6). Données lues par `staff_client_uploads(dossier)` (`security definer`, équipe du dossier ou `firm_admin`, sinon « introuvable »). |
| Emplacement Clio | `client_uploads.clio_file_name`, écrit par le traitement (`service_role`) après le dépôt. Il n'est pas lisible par les rôles de l'API : le client ne voit pas Clio. |
| Client | « Mes dépôts » garde **tout** l'historique, y compris les envois interrompus (« Envoi interrompu, déposez de nouveau »). Après un envoi, la page bascule sur « Mes dépôts » avec un message durable « Document envoyé, n° de confirmation DEP-… » (paramètre `sent`, format vérifié). |
| Rétention | Les lignes de dépôt ne sont jamais effacées (seuls les morceaux du fichier le sont). |

## Incident du 2026-12-22 : file bloquée par un gros fichier (migration `20261222120000_client_upload_queue_fix.sql`)
Constat en préprod : 10 dépôts « Non transmis » depuis le 12 décembre, tous avec 0 essai et le code `STALE`.
| Sujet | Décision |
|---|---|
| Cause | `client_upload_claim` renvoyait le fichier entier (base64) de plusieurs dépôts à la fois. Pour un fichier de 26 Mo, la requête dépassait la limite de 8 s de l'API (`statement_timeout` du rôle `authenticator`) et était annulée : rien n'était réservé. Le dépôt le plus ancien passant toujours en premier, toute la file restait bloquée jusqu'à ce que l'expiration (2 jours) marque tout « Non transmis » et efface les fichiers, sans avis. |
| Lecture | `client_upload_claim` ne renvoie plus que la liste des morceaux ; le serveur lit chaque morceau (3 Mo au plus) avec `client_upload_chunk`, réservé à `service_role` et aux dépôts en attente. |
| File | Un dépôt réservé à la fois. Un dépôt en difficulté consomme ses propres essais (code `LOAD_FAILED` si son fichier ne se lit pas) et ne bloque plus les autres. |
| Avis | Un dépôt « Non transmis » (5 essais épuisés, ou 2 jours d'attente) déclenche une notification urgente et un e-mail à la cliente (« déposez-le de nouveau ») et un e-mail à l'avocat responsable (sinon l'équipe, sinon les `firm_admin`), avec le numéro et, pour le cabinet, le nom du déposant. Jamais le nom du fichier. Le passage « Non transmis » est journalisé (`document.upload_failed`). |
| Attente | **2 jours**, inchangé : décision du responsable du projet (2026-12-22), pour ne pas garder plus longtemps des fichiers non analysés (migration `20261222130000_client_upload_expire_two_days.sql`, qui annule les 7 jours proposés d'abord). Un dépôt réservé depuis moins de 10 minutes n'expire jamais : son envoi à Clio peut être en cours. |
| Dépôts perdus | Les fichiers des 10 dépôts touchés ne sont plus dans le portail ; les clientes doivent les déposer de nouveau (à faire par le cabinet). |

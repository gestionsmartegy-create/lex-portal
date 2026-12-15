# Cartographie des pages — Portail Client Lex Canada (v2)

> v2 du 2026-10-01. La **maquette a été inspectée** (https://lexcanada-jdkordhm.manus.space/portal : écran de connexion et code des écrans du portail), ce qui lève la limite signalée dans `archive/page-map-v1.md`.
> Design détaillé : `docs/design-system.md` · Données fictives : `docs/mock-data.md`.

## 1. Arborescence

```mermaid
graph TD
  ROOT["/ → redirection /fr ou /en (Accept-Language)"]

  subgraph AUTH["Authentification — public"]
    L["/[locale]/login"]
    MFA["/[locale]/login/mfa"]
    FP["/[locale]/forgot-password"]
    RP["/[locale]/reset-password"]
    INV["/[locale]/invite/[token]"]
    SL["/[locale]/staff/login (Microsoft)"]
  end

  subgraph PORTAL["Portail client — rôle client + MFA"]
    P0["/[locale]/portal (tableau de bord)"]
    P1["/portal/matters"]
    P1D["/portal/matters/[matterId]"]
    P2["/portal/documents"]
    P3["/portal/messages"]
    P3D["/portal/messages/[conversationId]"]
    P4["/portal/billing"]
    P5["/portal/appointments"]
    P6["/portal/notifications"]
    P7["/portal/profile (+ /security)"]
  end

  subgraph ADMIN["Espace cabinet — staff / firm_admin"]
    A0["/[locale]/admin"]
    A1["/admin/clients"]
    A2["/admin/invitations"]
    A3["/admin/matters (+ /[matterId]/access, /[matterId]/tracking)"]
    A4["/admin/audit"]
    A5["/admin/sync"]
    A6["/admin/integrations"]
  end

  ROOT --> L
  L --> MFA --> P0
  INV --> MFA
  SL --> A0
  P0 --> P1 --> P1D
  P0 --> P2
  P0 --> P3 --> P3D
  P0 --> P4
  P0 --> P5
  P0 --> P6
  P0 --> P7
  A0 --> A1
  A0 --> A2
  A0 --> A3
  A0 --> A4
  A0 --> A5
  A0 --> A6
```

## 2. Pages

| Route | Rôle | Contenu | Source de données | Phase |
|---|---|---|---|---|
| `/[locale]/login` | Public | Écran partagé de la maquette, e-mail + mot de passe | Supabase Auth | 1 |
| `/[locale]/login/mfa` | Client connecté en `aal1` | Saisie TOTP ; enrôlement obligatoire à la 1re connexion | Supabase Auth MFA | 1 |
| `/[locale]/login/mfa/lost` | Public | Marche à suivre si l'application d'authentification est perdue (aucune réinitialisation en ligne, ADR 0012) | — | 1 |
| `/[locale]/admin/messages` | staff, firm_admin | Fils des dossiers de l'équipe, non-lus, nouveau message (ADR 0017) | Supabase (RLS) | 1 |
| `/[locale]/admin/messages/[conversationId]` | staff, firm_admin | Lire, répondre, clore (rejoindre le fil à l'ouverture) | Supabase (RLS) | 1 |
| `/[locale]/admin/security/mfa-reset` | firm_admin | Réinitialisation de la MFA d'un client après vérification d'identité (`docs/runbooks/mfa-reset.md`) | Supabase Auth (admin) | 1 |
| `/[locale]/forgot-password`, `/reset-password` | Public | Réinitialisation. Message neutre (« si un compte existe… ») : pas d'énumération des comptes | Supabase Auth | 1 |
| `/[locale]/invite/[token]` | Public, jeton valide | Activation : vérification du jeton, création du mot de passe, puis enrôlement MFA | `client_invitations` (serveur) | 1 |
| `/[locale]/staff/login` | Personnel | Bouton « Se connecter avec Microsoft » (tenant LEXCANADALAW.COM) | Entra ID via Supabase Auth | 1 |
| `/[locale]/portal` | Client | Bandeau action requise, 4 indicateurs, dossiers récents, messages récents | `client_dashboard_counts()`, `matters`, `messages`, `signature_requests` | 1 (mock) |
| `/portal/matters` | Client | Cartes dossier (numéro, titre, domaine, statut, progression, responsable), filtres | `matters` | 1 mock → 2 Clio |
| `/portal/matters/[matterId]` | Client | Onglets : Vue d'ensemble · Chronologie · Documents · Messages · Factures · Rendez-vous | `matters`, `matter_timeline_steps`, … | 1 mock → 2 |
| `/portal/documents` | Client | Onglets **Partagés par le cabinet / Mes dépôts / Signés** (= sous-dossiers SharePoint), filtre par dossier, pièces demandées, aperçu, téléchargement, signature, dépôt (**vers Clio, ADR 0046** : bouton « Déposer » sous chaque demande et dans « Mes dépôts », état de la transmission, n° de confirmation DEP-…, consignes « types et 30 Mo » visibles, e-mails de reçu et de refus) | `documents` (réf. **SharePoint**), `document_requests`, `signature_requests`, `client_uploads` | 1 mock → 3 |
| `/portal/messages` | Client | Fils par dossier, envoi si `read_write` | `conversations`, `messages` | 1 mock → 4 |
| `/portal/billing` | Client | Factures, soldes, statut, bouton Payer (désactivé tant que le fournisseur est mock) | `invoices`, `payments` | 1 mock → 2 lecture → 4 paiement |
| `/portal/appointments` | Client | Rendez-vous à venir et passés, fuseau America/Halifax, ajout au calendrier (.ics) ; **dates de cour** rendues visibles par l'avocat, avec consignes et lien virtuel (ADR 0028) | `appointments`, `client_court_dates()` | 1 mock → 2 |
| `/portal/search?q=` | Client | Résultats de la recherche globale de l'en-tête (« Search files, messages... »), groupés : dossiers, documents, messages ; limités par la RLS | `matters`, `documents`, `messages` | 1 |
| `/portal/notifications` | Client | Liste urgent / info / success, marquer comme lu, préférences | `notifications`, `notification_preferences` | 1 |
| `/portal/profile` | Client | Identité, langue, téléphone ; **Sécurité** : MFA, changement de mot de passe, « déconnecter tous les appareils » | `profiles`, Supabase Auth | 1 |
| `/[locale]/admin` | Staff, firm_admin | Vue d'ensemble : invitations en attente, erreurs de synchronisation, derniers événements | Plusieurs | 1 |
| `/admin/clients` | firm_admin (staff en lecture : ses clients) | Liste, statut, suspension, dossiers associés | `profiles`, `matter_access` | 1 |
| `/admin/invitations` | firm_admin | Créer une invitation (contact Clio + dossiers, chacun avec le **nom de son client** + niveau d'accès) ; liste avec le nom de la personne invitée ; renvoyer, révoquer | `client_invitations*` | 1 |
| `/admin/matters` (filtres : recherche par titre, numéro ou **nom du client** (repris de Clio), étiquette, type, avocat, statut, alerte — ADR 0021 ; affichage **liste ou tableau par étape** et **vues enregistrées** — ADR 0023), `/[matterId]/access` | firm_admin (staff : ses dossiers) | Équipe, accès clients, **révocation immédiate**, chronologie, documents, **lien « Ouvrir dans SharePoint »** (personnel seulement), état du dossier SharePoint | `matters`, `matter_team`, `matter_access` | 1 |
| `/admin/matters/[matterId]` (onglets) | équipe du dossier, firm_admin | **Espace Dossier** (ADR 0020) : vue d'ensemble, étapes et livrables, **cour** (dates de cour, ADR 0025), documents (dont l'**historique des dépôts clients** avec numéro et emplacement Clio, ADR 0046), équipe et accès, informations. `/tracking` et `/access` y redirigent. | `matters`, `matter_timeline_steps`, `matter_deliverables`, `document_requests`, `client_uploads`, `matter_team`, `matter_access` | 1 |
| `/admin/matters/new` | firm_admin | **Assistant d'ouverture** d'un dossier venu de Clio | idem | 1 |
| `/admin` | personnel | Accueil de l'espace cabinet, avec le panneau **« À surveiller »** : demandes et livrables en retard ou dus dans les 7 jours, dossiers inactifs depuis 14 jours (ADR 0023) | `document_requests`, `matter_deliverables`, `matters` | 1 |
| `/admin/court-calendar` | personnel (firm_admin : vue générale) | **Calendrier de cour** (ADR 0026) : mois, semaine, liste ; filtres bureau, avocat, tribunal, type, statut ; conflits d'horaire. L'accueil `/admin` affiche aussi les dates de cour des 14 prochains jours | `court_dates`, `court_date_attendees`, `matters`, `courts`, `offices` | 1 |
| `/admin/my-calendar` | personnel | **Mon agenda** (ADR 0031) : connecter son agenda Outlook (simulateur en attendant l'accès Microsoft du cabinet), plages occupées seulement, rappels de préparation J-7 et J-1 dans l'agenda « Lex Portail », synchroniser, déconnecter. Le firm_admin voit et coupe les connexions dans **Intégrations** | `private.calendar_connections` (par fonctions) | 1 |
| `/admin` | personnel | **Ma journée** (ADR 0033) : compteurs, mes audiences (confirmer), à traiter (messages, documents reçus, retards, contrats en relecture, changements Clio), à surveiller, créer, activité récente lisible (firm_admin). En-tête : recherche Ctrl K et cloche | `court_dates`, `conversations`, `documents`, `document_requests`, `matter_deliverables`, `contracts`, `audit.events` (firm_admin) | 1 |
| `/admin/contracts` | personnel | **Contrats** (ADR 0032) : liste (statut, client, « mes contrats »), nouveau contrat (client existant ou nouveau, dossier facultatif), rédaction par sections avec champs, verrou, versions, aide à la rédaction (simulateur IA), aperçu imprimable `/admin/contracts/[id]/print`. Onglet « Contrats » dans chaque dossier | `contracts`, `contract_sections`, `contract_versions` | 1 |
| `/api/contracts/[id]/docx` | personnel (équipe) | **Copie Word** d'un contrat validé (ADR 0039), générée à la demande, même 404 pour tout refus ; journalisée | `contract-docx` | 1 |
| `/api/contracts/[id]/pdf` | personnel (équipe), client destinataire | **PDF officiel** d'un contrat validé (ADR 0036), en flux, même 404 pour tout refus ; journalisé | `contract_pdf()` | 1 |
| `/portal/contracts` · `/portal/contracts/[id]` | client | **Mes contrats** (ADR 0035) : contrats envoyés seulement (version figée), annexe des services, impression, acceptation dans le portail (nom + case) ou « à signer dans Clio ». « Accepter : … » dans « Ce que vous devez faire » | `client_contracts()`, `client_contract()`, `client_contract_accept()` | 1 |
| `/admin/integrations` (section « Assistant IA ») | firm_admin | **Assistant IA** (ADR 0037) : activé ou non, plafond mensuel, coût estimé, consommation du mois ; « Créer un gabarit avec l'assistant IA » dans Modèles | `ai_settings`, `ai_month_usage()` | 1 |
| `/admin/contracts/templates` · `/clauses` · `/services` | personnel (modèles) ; firm_admin (clauses, services et taxes) | **Bibliothèque des contrats** (ADR 0034) : onglets Contrats / Modèles / Clauses / Services et taxes. Modèles : utiliser (`/admin/contracts/new?template=`), relire et publier, réglages. Clauses bilingues versionnées. Catalogue des services et taux de taxes par province (« à vérifier »). Dans l'éditeur : province du client, tableau des services avec taxes, « Insérer une clause… », « Enregistrer comme modèle » | `contract_templates`, `contract_template_versions`, `contract_clauses`, `service_catalog`, `contract_line_items`, `tax_rates` | 1 |
| `/admin/workload` | firm_admin | **Charge de travail** (ADR 0029) : par avocat (dossiers, responsable, dates de cour, conflits, livrables), par bureau, tribunal et domaine ; 30 ou 90 jours ; filtre bureau | `matters`, `matter_team`, `court_dates`, `matter_deliverables`, `staff_offices` | 1 |
| `/admin/offices` | firm_admin | **Bureaux et tribunaux** (ADR 0024) : bureaux (créer, modifier, archiver), personnel par bureau (bureau principal et autres), liste des tribunaux | `offices`, `staff_offices`, `courts` | 1 |
| `/admin/requests`, `/admin/requests/ask`, `/admin/requests/new` | personnel | **Demandes de documents** (ADR 0022 ; refonte du 2026-10-20) : onglet **Clients** par défaut (clients des dossiers ouverts, demandes en attente et en retard, recherche, bouton « Demander un document » par client) ; bouton **« Demander un document »** (client → dossier → document) ; onglet **Toutes les demandes** (filtres, actions groupées : relancer, reçu, annuler) ; même demande à plusieurs dossiers | `document_requests`, `matter_access`, `matter_tag_links` | 1 |
| `/admin/matters/[matterId]/tracking` | équipe du dossier, firm_admin | **Suivi du dossier** (ADR 0018, 0019 : type, étapes du modèle, informations du dossier, **documents demandés au client**) : étapes visibles par le client (ajouter, terminer, réordonner, modifier, supprimer), avancement calculé, **équipe du dossier** (ajout et retrait : firm_admin) | `matter_timeline_steps`, `matter_team` | 1 |
| `/admin/templates`, `/[typeId]` | firm_admin | **Modèles de dossiers** (ADR 0019) : types de dossier par groupe de pratique, étapes types, documents à demander, informations du dossier (champs visibles ou internes), bilingues | `matter_types`, `matter_type_steps`, `matter_type_documents`, `matter_type_fields` | 1 |
| `/admin/audit` | firm_admin | Journal filtrable (dossier, acteur, action, période), export CSV | `list_audit_events()` | 1 |
| `/admin/sync` | firm_admin | État des jobs, erreurs, relance manuelle, fraîcheur par ressource | `private.sync_jobs` (via serveur) | 2 |
| `/admin/integrations` | firm_admin | Connexion Clio (OAuth), Graph, fournisseurs (affiche uniquement le statut et les scopes, jamais de secret) | `private.integration_connections` (via serveur) | 2 |

## 3. Écarts volontaires par rapport à la maquette

| Maquette | Décision | Raison |
|---|---|---|
| Onglet « Integrations » visible par le client | Déplacé dans `/admin/integrations` | Information interne au cabinet, inutile et non pertinente pour un client |
| « Protected by 256-bit SSL encryption » | « Connexion chiffrée (TLS) · Authentification à deux facteurs » | Formulation exacte et vérifiable |
| Aucune étape MFA | Écran `/login/mfa` obligatoire | `security.md` : MFA obligatoire pour les clients |
| Aucun accès personnel | `/staff/login` (Microsoft) + `/admin` | Exigence Entra ID |
| Interface 100 % anglaise | FR/EN complet, FR par défaut (à confirmer) | `product-requirements.md` §4 |
| Pas de rendez-vous ni de profil | Pages ajoutées | `mvp-scope.md` (calendrier et profil sont dans le MVP) |
| Données en dur | Fixtures `is_mock = true` + badge « Données de démonstration » | Ne jamais présenter des données fictives comme réelles |

## 4. Comportements transversaux

- **Garde d'accès** : le middleware redirige `/portal/*` vers login (sans session) ou vers MFA (si `aal1`). Le layout serveur revérifie le rôle (`requireRole`). La RLS fait la vérification finale.
- **Identifiant inconnu ou interdit** : la même page 404 dans les deux cas. On ne distingue jamais « n'existe pas » de « pas autorisé ».
- **Fraîcheur** : toute donnée issue de Clio affiche `FreshnessIndicator` (« Mis à jour il y a X min »). Au-delà de 24 h, avertissement « Données possiblement périmées ».
- **États** : chaque page prévoit un état de chargement (squelettes), un état vide (message et action utile) et un état d'erreur (message neutre, sans détail technique).
- **Expiration de session** : retour au login avec un message, puis redirection vers la page demandée.

> Ajout (ADR 0038) : l'onglet « Cour » d'un dossier lié à Clio affiche « Agenda Clio du dossier » (lecture, bouton « Importer ») ; l'éditeur d'un contrat validé affiche « Rangement du contrat » (Clio, SharePoint).

# Questions ouvertes — Phase 0

## Clio

| Question | Conséquence si non répondue | Priorité |
|---|---|---|
| L'API permet-elle réellement l'upload de documents pour le compte canadien retenu, et avec quelles permissions ? | Impossible de confirmer le flux de téléversement direct vers Clio en alternative à SharePoint | Élevée |
| La messagerie Clio for Clients est-elle exposée en écriture par API ? | Détermine l'architecture de la messagerie (intégration vs Supabase vs redirection) | Élevée |
| Quel est le catalogue exact des événements webhook disponibles (`bill.*`, `document.*`) pour le compte canadien ? | Détermine la nécessité d'une synchronisation périodique plus fréquente en secours | Moyenne |
| L'endpoint de création de lien de paiement Clio Payments est-il disponible et documenté pour un compte canadien ? | Détermine si Clio Payments est retenu comme `PaymentProvider` principal | Élevée |

## Microsoft 365 / SharePoint

| Question | Conséquence | Priorité |
|---|---|---|
| SharePoint est-il confirmé comme dépôt documentaire officiel pour les documents partagés avec les clients (et non seulement en interne) ? | Détermine l'ensemble de l'architecture documentaire du portail | Critique |
| Existe-t-il déjà un site/bibliothèque dédié, ou faut-il le créer ? | Impact sur le calendrier de la Phase 3 | Élevée |
| Qui a l'autorité pour créer l'App Registration Azure ? | Bloquant pour tout développement de l'intégration Graph | Élevée |

## Sécurité

| Question | Conséquence | Priorité |
|---|---|---|
| Le cabinet a-t-il déjà un coffre-fort de secrets (Key Vault ou autre) ou faut-il en prévoir un dans le périmètre du portail ? | Détermine l'architecture de gestion des jetons OAuth | Élevée |
| Quel fournisseur d'analyse antivirus est acceptable pour le cabinet ? | Bloquant pour le téléversement sécurisé | Moyenne |

## Documents

| Question | Conséquence | Priorité |
|---|---|---|
| Quelle politique de rétention documentaire s'applique déjà aux dossiers clients ? | Détermine les règles de purge du cache Supabase | Moyenne |

## Paiements

| Question | Conséquence | Priorité |
|---|---|---|
| Le cabinet a-t-il déjà un compte Clio Payments actif, ou faut-il envisager Stripe/un fournisseur canadien alternatif ? | Détermine le fournisseur `PaymentProvider` du MVP | Élevée |

## Signatures

| Question | Conséquence | Priorité |
|---|---|---|
| ~~Le cabinet a-t-il déjà un compte DocuSign (ou équivalent) ?~~ | ✅ Sans objet : signature dans Clio (option A, 2026-10-15) | — |

## Utilisateurs

| Question | Conséquence | Priorité |
|---|---|---|
| Le personnel interne doit-il un jour se connecter au portail (au-delà de Clio/M365), avec fédération Entra ID ? | Détermine si une brique SSO doit être prévue architecturalement dès le MVP même si non activée | Moyenne |

## Confidentialité

| Question | Conséquence | Priorité |
|---|---|---|
| Une analyse d'impact relative à la vie privée (AIVP) a-t-elle déjà été réalisée pour un projet similaire au cabinet ? | Détermine le calendrier de validation juridique avant mise en production | Élevée |

## Exploitation

| Question | Conséquence | Priorité |
|---|---|---|
| Quel hébergeur/plan (Vercel, Azure, autre) le cabinet souhaite-t-il retenir à terme ? | Influence directement la matrice de décision d'architecture | Élevée |

## Sources et niveau de confirmation

Toutes ces questions découlent directement des points marqués « à valider » dans `clio-api-mapping.md`, `sharepoint-integration.md`, `architecture-evaluation.md` et `privacy-and-data-residency.md`.

## Ajouts du 2026-10-01 (reconstruction)

| Question | Conséquence si non répondue | Priorité |
|---|---|---|
| **Pourquoi un portail sur mesure plutôt que Clio for Clients**, le portail natif inclus dans Clio (messages, documents, factures) ? | Risque de développer ce que le cabinet possède déjà. À justifier par écrit (image de marque, intégration SharePoint, bilinguisme, expérience client…) | **Critique** |
| Hébergement final : Vercel (déjà utilisé) ou Azure App Service (cité dans `technical-access-requirements.md`) ? | Choix du worker de synchronisation (Vercel Cron ou Azure Functions) et du coffre-fort (Supabase Vault ou Azure Key Vault). Le code reste neutre en attendant | Élevée |
| Accès administrateur au projet Supabase « lex law » existant et région réelle ? | Sinon : nouveau projet en `ca-central-1` (ADR 0002) | Élevée |
| Cadre réglementaire applicable : LPRPDE + règles de la Nova Scotia Barristers' Society (infonuagique) ; Loi 25 seulement pour les clients du Québec ? | Contenu de l'AIVP et des mentions de confidentialité | Élevée |
| ~~Langue par défaut du portail~~ | ✅ **Anglais** (ADR 0006) ; détection du navigateur active | — |
| ~~Couleur des liens en petit texte~~ | ✅ **`gold-ink #8A6D1A`** (ADR 0006), ajusté à **`#7F6416`** pour le contraste AA sur fond gris (ADR 0011), validé le 2026-10-02 | — |
| Domaine du portail (`portal.lexcanadalaw.com` ?) | URI de redirection OAuth de production (Clio, Entra), CSP, e-mails | Élevée |
| Qui est le premier firm_admin ? | Personne ne peut inviter de client | Élevée |
| Taille maximale des fichiers, formats acceptés | Paramètres d'interface (Phase 3) | Moyenne |
| L'écran « Integrations » de la maquette doit-il exister ? (retiré du portail client, éventuellement dans `/admin`) | Périmètre de l'espace admin | Faible |
| ~~Fournisseur de signature : DocuSign ou Adobe Sign ?~~ | ✅ Tranché le 2026-10-01 : DocuSign (ADR 0005), **remplacé le 2026-10-15 par la signature dans Clio** (option A) | — |
| ~~SharePoint : site à créer ou structure existante ?~~ | ✅ **Réponse du 2026-10-01 : les dossiers clients existent déjà dans SharePoint ET dans Clio.** Reste à décrire : l'arborescence SharePoint actuelle (site, bibliothèque, nommage) et le rôle de chacun (voir la question suivante) | Élevée |
| **Répartition SharePoint / Clio** : quels fichiers vivent dans SharePoint, lesquels dans Clio Documents, et y a-t-il une synchronisation entre les deux (manuelle, intégration Clio, Power Automate) ? Lequel est la référence pour les fichiers **partagés avec le client** ? | Détermine si le portail lit SharePoint seul (ADR 0004) ou les deux sources ; risque de doublons ou de versions divergentes | **Critique** |
| **Antivirus des dépôts client** : option A (antivirus du portail avant SharePoint) ou option B (Microsoft Defender dans SharePoint) ? — **en cours de validation par le cabinet (2026-10-01)**. 2026-11-30 : les dépôts vont dans **Clio Documents** (décision du responsable). Candidats au Canada : AWS GuardDuty ou Scanii (Montréal). En attendant, dépôt **sans antivirus**, marqué « NON ANALYSÉ » (ADR 0046, temporaire) | Pipeline de téléversement et résidence des fichiers. À trancher avant le lancement officiel | Élevée |
| ~~Les documents doivent-ils aussi exister dans Clio Documents ?~~ | ✅ Oui, ils existent déjà dans les deux : voir « Répartition SharePoint / Clio » ci-dessus | — |
| Le texte « Platform Vision » de la maquette (portail à la marque Lex Canada qui masque Clio) est-il la justification officielle du portail sur mesure ? | Ferme la question critique « pourquoi pas Clio for Clients » | Élevée |

## Ajouts du 2026-10-02 (revue des bonnes pratiques, ADR 0011)

| Question | Conséquence si non répondue | Priorité |
|---|---|---|
| ~~Durée des sessions~~ | ✅ **30 min d'inactivité**, avertissement et compte à rebours de 2 min, 12 h au maximum (2026-10-02, ADR 0012) | — |
| ~~Perte du téléphone (MFA)~~ | ✅ Procédure déléguée et définie le 2026-10-02 : réinitialisation par un firm_admin après rappel au numéro de Clio (ADR 0012, `docs/runbooks/mfa-reset.md`) | — |
| **Outil de surveillance** (erreurs et alertes) : lequel, avec des données hébergées au Canada et les données personnelles retirées ? | Les rapports CSP et les anomalies de connexion restent dans les logs, sans alerte | Élevée |
| ~~Plan Supabase Pro~~ | ✅ **Oui, en production** (2026-10-02). À activer alors : mots de passe fuités, `timebox`, PITR, Auth Hooks (ADR 0010, M1) | — |
| **Passkeys (WebAuthn)** : à proposer aux clients en plus du code TOTP ? | Les passkeys résistent à l'hameçonnage, contrairement au TOTP. La disponibilité dans Supabase reste à vérifier | Moyenne |
| **CAPTCHA** sur la connexion et le mot de passe oublié : oui ou non, et quel fournisseur (Cloudflare Turnstile, hCaptcha) ? | La limitation de débit reste la seule protection contre les robots | Moyenne |
| **Alerte « nouvelle connexion »** par e-mail : souhaitée ? | Elle demande de reconnaître les appareils (sinon un e-mail à chaque connexion) | Faible |
| ~~Adresse de signalement des failles (security.txt)~~ | ✅ **admin@lexcanadalaw.com** (2026-10-02, ADR 0011). Domaine **`lexcanadalaw.com`** confirmé, aussi pour l'administrateur Microsoft 365 (2026-10-02) | — |

## Décisions du 2026-10-02 (préproduction, ADR 0013)

| Question | Décision | — |
|---|---|---|
| ~~Hébergement final : Vercel ou Azure ?~~ | ✅ **Vercel** | — |
| ~~Accès au projet Supabase « lex law » existant et région réelle ?~~ | ✅ **Non réutilisé** (décision du 2026-10-29) : **nouveau projet** Supabase en `ca-central-1`, créé par le cabinet ; l'adresse de l'ancien projet a été retirée de l'application Entra | — |
| ~~Fournisseur d'e-mails de production~~ | ✅ **SMTP Microsoft 365** (boîte du cabinet) | — |
| ~~Coffre-fort des jetons OAuth : Supabase Vault ou Azure Key Vault ?~~ | ✅ **Supabase Vault** | — |
| Domaine de préproduction (`portal-preprod.lexcanadalaw.com` ?) puis de production | Adresses de retour OAuth (Clio, Entra), Site URL Supabase | Élevée |
| ~~Hébergement de **production** : Vercel (ADR 0013) ou le VPS Hostinger ?~~ | ✅ **Vercel (région Montréal `yul1`) + Supabase hébergé (`ca-central-1`)**, décision du responsable du projet le 2026-10-29 (ADR 0041). Azure App Service écarté pour l'instant ; le VPS reste le serveur de test | — |

## Décisions du 2026-10-15 (responsable du projet)

| Question | Décision | Conséquence |
|---|---|---|
| ~~Signature électronique : option A (dans Clio) ou B (Dropbox Sign API) ?~~ | ✅ **Option A : signature dans Clio.** Remplace le choix DocuSign de l'ADR 0005 pour le parcours prévu. | La plateforme dépose le document dans le dossier Clio (API Documents, confirmée). L'avocat lance la signature depuis Clio, puisque Clio ne permet pas de la lancer par l'API (vérifié le 2026-10-07). Aucun fournisseur de signature n'est à intégrer. |
| ~~Fournisseur d'IA pour l'aide à la rédaction~~ | ✅ **OpenAI (API)** | Les appels se font depuis le serveur seulement. **Tranché le 2026-11-25 par le responsable du projet (ADR 0044)** : textes de contrats **masqués** envoyés (accord du cabinet) ; conservation d'environ 30 jours chez OpenAI acceptée pour le soft launch, conservation zéro à demander avec le compte business (décembre 2026) ; plafond mensuel de 50 $ réglé dans l'écran « Assistant IA ». Les données sont traitées hors du Canada. |
| ~~Liste des bureaux~~ | ✅ **Ottawa (ON), Halifax (N.-É.), Montréal (QC)**, plus **Moncton (N.-B., siège social)** ajouté le 2026-10-16. Adresses de Moncton, Halifax et Ottawa : lexcanadalaw.com/contact. **Montréal : adresse à fournir** (absent du site) | Fuseaux : Ottawa et Montréal à l'heure de l'Est, Halifax à l'heure de l'Atlantique. **Montréal fait entrer le Québec dans le périmètre** : Loi 25 sur la protection des renseignements personnels, tribunaux du Québec (procédure civile du Québec, audiences surtout en français) et jours fériés du Québec. Reste à fournir : l'adresse de chaque bureau et le bureau principal de chaque avocat. |
| Loi 25 (Québec) : obligations pour les clients du bureau de Montréal | **À valider par le cabinet** (responsable de la protection des renseignements personnels, EFVP avant tout transfert hors Québec, dont OpenAI) | **Assistant IA (ADR 0044, 2026-11-25)** : le responsable du projet a choisi de **ne pas bloquer** l'IA pour les clients du Québec ; l'usage relève du jugement professionnel de l'avocat. Risque accepté : EFVP non faite avant l'envoi à OpenAI (hors Québec). Les autres obligations de la Loi 25 restent à valider par le cabinet. |

## Décisions du 2026-10-16 (calendrier de cour)

| Question | Décision | Conséquence |
|---|---|---|
| ~~Qui peut confirmer une date de cour ?~~ | ✅ **Tout membre de l'équipe du dossier, adjoint·e·s compris** (courriel de la direction du 2026-10-16) | Comportement déjà en place (ADR 0025) |
| ~~Accès des adjoint·e·s au calendrier de cour~~ | ✅ **Tout le cabinet**, en lecture seule hors de leurs équipes ; numéro du dossier seulement (pas le titre) hors équipe | ADR 0027 ; désignation par le firm_admin |
| Adresse du bureau de Montréal | **À fournir** (téléphone connu : 514-533-0112) | Absente du site lexcanadalaw.com |

## Questions du 2026-10-17 (connexion des agendas, ADR 0031)

| Question | Pourquoi c'est important | Priorité |
|---|---|---|
| ~~Importer les dates de cour saisies directement dans Clio ?~~ | ✅ **Oui, celles dont le type d'événement Clio est « Cour » / « Court »** (responsable du projet, 2026-10-28, ADR 0038). Les autres rendez-vous restent importables à la main depuis l'onglet « Cour » du dossier. | Moyenne |
| ~~Accès Microsoft 365 pour les agendas Outlook~~ | ✅ **Application « Lex Portail — Agendas » enregistrée le 2026-11-10** (ADR 0043, `docs/outlook-integration.md` §8). Reste le secret et le premier essai réel | — |
| **Date changée dans Clio et visible du client** : faut-il la masquer au client tant qu'un avocat ne l'a pas reconfirmée ? Aujourd'hui, le client voit la nouvelle heure, marquée « à confirmer » | Évite d'annoncer au client une heure saisie par erreur dans Clio | Moyenne |
| Rappels de préparation : **J-7 et J-1** vous conviennent-ils ? Faut-il d'autres échéances (J-30 pour un procès) ? | Valeurs par défaut posées par le plan (E12) ; facile à changer | Faible |

## Décisions du 2026-10-18 (contrats, plan `docs/plan-contrats.md`)

| Question | Décision | Conséquence |
|---|---|---|
| ~~Où ranger les contrats et documents générés par la plateforme ?~~ | ✅ **Dans Clio Documents ET dans SharePoint** (responsable du projet) | Le même fichier final est déposé dans les deux, avec les mêmes identifiants, et redéposé à chaque nouvelle version. Le dépôt Clio par l'API reste à vérifier sur le compte de test ; SharePoint est en simulateur jusqu'à l'accès Microsoft. La question générale « Répartition SharePoint / Clio » (lecture des documents partagés avec le client) reste ouverte. |
| Vrais modèles de contrats à mettre dans la bibliothèque en premier | **À fournir** (fichiers Word du cabinet, sans données de clients) | 3 modèles de démonstration en attendant |
| Québec : imposer la version française d'abord pour un client du bureau de Montréal (Charte de la langue française) ? | **À décider par le cabinet** | Par défaut : langue du client, français toujours disponible |
| ~~Qui valide un document avant dépôt : l'avocat responsable seulement, ou tout avocat de l'équipe ?~~ | ✅ **Tout avocat de l'équipe** (responsable, d'origine, collaborateur) et le firm_admin ; pas les adjoint·e·s (responsable du projet, 2026-10-21, ADR 0036) | Règle appliquée à la validation des contrats ; à reprendre pour le dépôt dans Clio et SharePoint (lot 4) |

## Décisions du 2026-10-19 (contrats, lot 2, ADR 0034)

| Question | Décision | Conséquence |
|---|---|---|
| ~~Conditions générales du cabinet : faire renseigner ou signer ?~~ | ✅ **Les deux, au choix** (responsable du projet) : acceptation dans le portail pour des conditions générales, signature dans Clio pour un vrai contrat | Mode de signature porté par chaque modèle ; parcours au lot 3 |
| ~~Version française des conditions générales~~ | ✅ **Brouillon français à faire valider par un avocat** | Modèles FR en brouillon « À faire valider », publiés par un firm_admin après relecture |
| ~~Un ou deux modèles de conditions générales ?~~ | ✅ **Deux** : « Entreprises et organisations » et « Particuliers et familles » | 2 modèles EN publiés, 2 brouillons FR |
| Taux de taxes par province | **À confirmer par le cabinet** | Taux de départ marqués « à vérifier » (page Services et taxes) |
| Vrais services et tarifs du cabinet | **À fournir** | 5 services de démonstration en attendant |

## Décisions du 2026-10-20 (portail client, ADR 0035)

| Question | Décision | Conséquence |
|---|---|---|
| ~~Qui peut envoyer un contrat au client ?~~ | ✅ **Tout membre de l'équipe du dossier**, adjoint·e·s compris (et le firm_admin) | Même règle que la confirmation des dates de cour |
| ~~Une date de cour est-elle visible du client automatiquement ?~~ | ✅ **Non** : l'équipe coche « visible au client » | Avis au client seulement pour les dates visibles |
| Valeur juridique de l'acceptation dans le portail pour un contrat autre que les conditions générales | **À confirmer par le cabinet** | Par défaut, le mode « Clio » reste disponible pour les vrais contrats |

## Décisions du 2026-10-21 (contrats, lot 3, ADR 0036)

| Question | Décision | Conséquence |
|---|---|---|
| ~~Format du contrat validé~~ | ✅ **PDF officiel** ; copie Word de travail ajoutée le 2026-10-28 à la demande du responsable du projet (ADR 0039) | PDF officiel avec empreinte SHA-256 ; Word pour l'équipe seulement |
| ~~Qui valide un contrat sans dossier ?~~ | ✅ **Le firm_admin seulement** (responsable du projet, 2026-10-21) | Un avocat qui rédige sans dossier fait valider par un administrateur, ou rattache d'abord le contrat à un dossier |

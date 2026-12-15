# ADR 0047 — Formulaire de contact du site lexcanadalaw.com relayé par le portail

- **Statut** : accepté (2026-12-15, responsable du projet).
- **Contexte** : le site vitrine lexcanadalaw.com quitte Netlify pour Vercel (projet `lexcanadalaw`, distinct du portail). Son formulaire de contact doit envoyer chaque message à la boîte du cabinet.
  - Resend fait passer les messages aux États-Unis, alors que le bureau de Montréal fait entrer la Loi 25 dans le périmètre.
  - Le SMTP Microsoft 365 du cabinet est déjà configuré dans le portail, mais son mot de passe est enregistré en « Sensitive » : il ne peut pas être recopié dans le projet du site sans passer par le cabinet.

## Décision
| # | Sujet | Décision |
|---|---|---|
| 1 | Chemin | La fonction du site (`api/contact.js`) transmet le message, **de serveur à serveur**, à `POST /api/site/contact` du portail. Le portail l'envoie par son SMTP Microsoft 365 à `SITE_CONTACT_TO`, par défaut `info@lexcanadalaw.com`. « Répondre à » est l'adresse du visiteur. |
| 2 | Accès | Un secret partagé `SITE_CONTACT_SECRET` (au moins 32 caractères) est saisi par le responsable dans les deux projets Vercel. Il est comparé en temps constant. S'il manque ou ne correspond pas, la route répond **404**, comme pour la synchronisation planifiée (ADR 0014). La route n'ouvre aucune session et ne lit ni n'écrit aucune donnée métier. Seule la limite de débit écrit dans `private.rate_limit_buckets` : l'IP du visiteur y est gardée temporairement, le temps de la fenêtre, comme pour `login:ip:`. |
| 3 | Validation | Schéma Zod `server/validation/site-contact.ts`, avec les mêmes limites que le site : 200 caractères par champ, 5 000 pour le message, 20 Ko au plus, JSON uniquement. Le courriel est validé, et un prénom ou un nom est exigé. Les caractères de contrôle sont retirés, ce qui empêche toute injection d'en-tête. Le HTML de l'e-mail est échappé. |
| 4 | Débit | Les règles existantes sont réutilisées, sans toucher à `server/security/` : 10 messages par heure pour une même IP de visiteur (`invitationAcceptByIp`), et 30 par 10 minutes pour tout le site (`messageSendByUser`). Le site transmet l'IP du visiteur (`x-visitor-ip`), qui n'est prise en compte qu'une fois le secret vérifié. **À faire par le responsable technique** : créer des règles dédiées. |
| 5 | Exception assumée | C'est le **seul** e-mail du portail qui contient des données personnelles : le message du visiteur. La règle « le lien seulement » reste valable partout ailleurs. Cet e-mail est envoyé **au cabinet uniquement**, depuis sa propre boîte Microsoft 365, et les données ne quittent donc pas son compte. Rien n'est enregistré en base. Les journaux ne portent que des codes d'erreur. |
| 6 | Sans SMTP | Si `SMTP_URL` est absente, la route répond 503 au lieu d'un envoi simulé qui perdrait le message. |

## Conséquences
- Une panne du portail rend aussi le formulaire du site indisponible : le site affiche alors son message d'erreur.
- `scripts/audit-routes.mts` doit reconnaître `SITE_CONTACT_SECRET` comme vérification de secret. Le fichier est réservé au responsable technique : en attendant, l'audit local marque la route ❌. La CI n'est pas concernée.
- Le jour où le site disposera de sa propre boîte d'envoi (variable `SMTP_URL` dans le projet du site), il pourra envoyer directement et ce relais pourra être retiré.

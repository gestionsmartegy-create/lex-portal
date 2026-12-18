/**
 * Prénom ou nom d'une personne : lettres (tous alphabets, accents compris), espaces, trait d'union,
 * apostrophe (droite ou typographique) et point en fin de mot, en commençant par une lettre. Décision du responsable
 * du projet (2026-12-17) : le nom du profil paraît dans l'e-mail de dépôt envoyé au cabinet, il ne doit
 * donc pas pouvoir contenir une adresse web, des chiffres ou des symboles (ADR 0046).
 */
// Le point n'est permis qu'en fin de mot (« St. Pierre », « J.-F. ») : « www.exemple.com » est refusé.
export const PERSON_NAME_PATTERN = /^\p{L}(?:[\p{L}\p{M} '’-]|\.(?=[\s-]|$))*$/u;

export function isPersonName(value: string): boolean {
  return PERSON_NAME_PATTERN.test(value);
}

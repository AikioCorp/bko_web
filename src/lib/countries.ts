export const PAN_AFRICAN_CODE = "XA";
export const PAN_AFRICAN_NAME = "Panafricain";
export const PAN_AFRICAN_FLAG = "🌍";

export type CountryLike = {
  id?: string | null;
  code?: string | null;
  name?: string | null;
  flagEmoji?: string | null;
} | null | undefined;

/** Libellé lisible d'un pays. Panafricain (XA) s'affiche « Panafricain 🌍 », jamais « XA ». */
export function countryDisplayName(country: CountryLike, fallbackCode?: string | null): string {
  const code = (country?.code || country?.id || fallbackCode || "").toString().toUpperCase();
  const name = (country?.name || "").trim();
  if (code === PAN_AFRICAN_CODE) {
    return `${name && name.toUpperCase() !== PAN_AFRICAN_CODE ? name : PAN_AFRICAN_NAME} ${country?.flagEmoji || PAN_AFRICAN_FLAG}`;
  }
  return name || code;
}

/** Même chose, avec le drapeau devant pour les autres pays (listes déroulantes). */
export function countryOptionLabel(country: CountryLike): string {
  const code = (country?.code || country?.id || "").toString().toUpperCase();
  if (code === PAN_AFRICAN_CODE) return countryDisplayName(country);
  return `${country?.flagEmoji ? `${country.flagEmoji} ` : ""}${country?.name || code}`;
}

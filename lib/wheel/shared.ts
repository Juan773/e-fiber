/** Utilidades de la ruleta que se pueden usar tanto en el servidor como en el navegador. */

export const RULETA_BASE_URL = (process.env.NEXT_PUBLIC_RULETA_URL ?? "https://e-fiber-ruleta.vercel.app").replace(/\/$/, "");

export const WHEEL_STATUSES = ["Activa", "Pausada", "Cerrada"] as const;

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

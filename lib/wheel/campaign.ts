import { Prisma } from "@prisma/client";
import { WHEEL_STATUSES, slugify } from "./shared";

export { RULETA_BASE_URL, WHEEL_STATUSES, slugify } from "./shared";

export interface PrizeInput {
  id?: string;
  label: string;
  color: string;
  weight: number;
  stock: number | null;
  isWinning: boolean;
  active: boolean;
}

export interface CampaignInput {
  name: string;
  slug: string;
  description?: string | null;
  terms?: string | null;
  status: string;
  startsAt?: string | null;
  endsAt?: string | null;
  prizes: PrizeInput[];
}

/** Valida y normaliza lo que llega del formulario. Devuelve un mensaje de error o los datos limpios. */
export function parseCampaign(body: unknown): { error: string } | { data: CampaignInput } {
  const b = (body ?? {}) as Record<string, unknown>;
  const name = String(b.name ?? "").trim();
  const slug = slugify(String(b.slug || name));
  const status = String(b.status ?? "Activa");
  if (!name) return { error: "El nombre es obligatorio." };
  if (!slug) return { error: "El enlace (slug) no es válido." };
  if (!WHEEL_STATUSES.includes(status as (typeof WHEEL_STATUSES)[number])) return { error: "Estado no válido." };

  const rawPrizes = Array.isArray(b.prizes) ? (b.prizes as Record<string, unknown>[]) : [];
  const prizes: PrizeInput[] = rawPrizes
    .map((p) => ({
      id: p.id ? String(p.id) : undefined,
      label: String(p.label ?? "").trim().slice(0, 60),
      color: /^#[0-9a-fA-F]{6}$/.test(String(p.color)) ? String(p.color) : "#F26A1B",
      weight: Math.max(0, Math.floor(Number(p.weight) || 0)),
      stock: p.stock === null || p.stock === "" || p.stock === undefined ? null : Math.max(0, Math.floor(Number(p.stock))),
      isWinning: p.isWinning !== false,
      active: p.active !== false,
    }))
    .filter((p) => p.label);

  const playable = prizes.filter((p) => p.active && p.weight > 0);
  if (playable.length < 2) return { error: "Agrega al menos 2 premios activos con probabilidad mayor a 0." };
  if (prizes.filter((p) => p.active).length > 12) return { error: "Máximo 12 premios activos para que la ruleta se lea bien." };

  return {
    data: {
      name: name.slice(0, 100),
      slug,
      description: b.description ? String(b.description) : null,
      terms: b.terms ? String(b.terms) : null,
      status,
      startsAt: b.startsAt ? String(b.startsAt) : null,
      endsAt: b.endsAt ? String(b.endsAt) : null,
      prizes,
    },
  };
}

/** "2026-12-10" → inicio o fin de ese día en hora de Lima (UTC-5, sin horario de verano). */
function limaDate(day: string | null | undefined, time: string): Date | null {
  if (!day) return null;
  return new Date(day.length === 10 ? `${day}T${time}-05:00` : day);
}

export function campaignFields(c: CampaignInput) {
  return {
    name: c.name,
    slug: c.slug,
    description: c.description,
    terms: c.terms,
    status: c.status,
    startsAt: limaDate(c.startsAt, "00:00:00.000"),
    endsAt: limaDate(c.endsAt, "23:59:59.999"),
  };
}

export const campaignInclude = {
  prizes: { orderBy: { sortOrder: "asc" } },
  _count: { select: { spins: true } },
} satisfies Prisma.WheelCampaignInclude;

export function isUniqueSlugError(e: unknown) {
  return e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002";
}

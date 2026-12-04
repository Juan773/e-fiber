import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { campaignFields, campaignInclude, isUniqueSlugError, parseCampaign } from "@/lib/wheel/campaign";

export const dynamic = "force-dynamic";

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  const parsed = parseCampaign(await req.json());
  if ("error" in parsed) return NextResponse.json({ error: parsed.error }, { status: 400 });
  const c = parsed.data;

  try {
    const campaign = await prisma.$transaction(async (tx) => {
      await tx.wheelCampaign.update({ where: { id: params.id }, data: campaignFields(c) });

      const existing = await tx.wheelPrize.findMany({
        where: { campaignId: params.id },
        select: { id: true, _count: { select: { spins: true } } },
      });
      const keep = new Set(c.prizes.map((p) => p.id).filter(Boolean));

      // Premios quitados del formulario: se borran si nadie los ganó; si ya salieron, solo se desactivan
      for (const old of existing.filter((p) => !keep.has(p.id))) {
        if (old._count.spins > 0) await tx.wheelPrize.update({ where: { id: old.id }, data: { active: false } });
        else await tx.wheelPrize.delete({ where: { id: old.id } });
      }

      for (const [i, p] of Array.from(c.prizes.entries())) {
        const data = { label: p.label, color: p.color, weight: p.weight, stock: p.stock, isWinning: p.isWinning, active: p.active, sortOrder: i };
        if (p.id && existing.some((e) => e.id === p.id)) await tx.wheelPrize.update({ where: { id: p.id }, data });
        else await tx.wheelPrize.create({ data: { ...data, campaignId: params.id } });
      }

      return tx.wheelCampaign.findUniqueOrThrow({ where: { id: params.id }, include: campaignInclude });
    });
    return NextResponse.json(campaign);
  } catch (e) {
    if (isUniqueSlugError(e)) return NextResponse.json({ error: "Ya existe una campaña con ese enlace." }, { status: 409 });
    throw e;
  }
}

export async function DELETE(_: NextRequest, { params }: { params: { id: string } }) {
  const spins = await prisma.wheelSpin.count({ where: { campaignId: params.id } });
  if (spins > 0) {
    return NextResponse.json(
      { error: `Esta campaña ya tiene ${spins} participaciones. Ciérrala en lugar de eliminarla para no perder los resultados.` },
      { status: 409 },
    );
  }
  await prisma.wheelCampaign.delete({ where: { id: params.id } });
  return NextResponse.json({ ok: true });
}

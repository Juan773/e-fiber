import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { campaignFields, campaignInclude, isUniqueSlugError, parseCampaign } from "@/lib/wheel/campaign";

export const dynamic = "force-dynamic";

export async function GET() {
  const campaigns = await prisma.wheelCampaign.findMany({
    include: campaignInclude,
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json(campaigns);
}

export async function POST(req: NextRequest) {
  const parsed = parseCampaign(await req.json());
  if ("error" in parsed) return NextResponse.json({ error: parsed.error }, { status: 400 });
  const c = parsed.data;

  try {
    const campaign = await prisma.wheelCampaign.create({
      data: {
        ...campaignFields(c),
        prizes: {
          create: c.prizes.map((p, i) => ({
            label: p.label,
            color: p.color,
            weight: p.weight,
            stock: p.stock,
            isWinning: p.isWinning,
            active: p.active,
            sortOrder: i,
          })),
        },
      },
      include: campaignInclude,
    });
    return NextResponse.json(campaign, { status: 201 });
  } catch (e) {
    if (isUniqueSlugError(e)) return NextResponse.json({ error: "Ya existe una campaña con ese enlace." }, { status: 409 });
    throw e;
  }
}

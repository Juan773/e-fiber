import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const campaignId = req.nextUrl.searchParams.get("campaignId") ?? undefined;
  const spins = await prisma.wheelSpin.findMany({
    where: campaignId ? { campaignId } : undefined,
    include: {
      prize: { select: { label: true, color: true, isWinning: true } },
      campaign: { select: { name: true } },
      client: { select: { id: true, firstName: true, lastName: true } },
    },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json(spins);
}

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";

/** Marca o desmarca un premio como entregado. */
export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  const { claimed } = await req.json();
  const spin = await prisma.wheelSpin.update({
    where: { id: params.id },
    data: { claimed: Boolean(claimed), claimedAt: claimed ? new Date() : null },
  });
  return NextResponse.json(spin);
}

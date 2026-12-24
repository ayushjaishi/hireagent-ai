import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { errorResponse, fail } from "@/lib/http";

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getCurrentUser(); if (!user) return fail("Unauthorized", 401);
    const { id } = await params;
    const { count } = await prisma.job.deleteMany({ where: { id, userId: user.id } });
    return count ? NextResponse.json({ ok: true }) : fail("Job not found.", 404);
  } catch (e) { return errorResponse(e); }
}

import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { errorResponse, fail } from "@/lib/http";
import { careerSchema } from "@/lib/career";

export async function GET() {
  try {
    const user = await getCurrentUser(); if (!user) return fail("Unauthorized", 401);
    const record = await prisma.careerProfile.findUnique({ where: { userId: user.id } });
    return NextResponse.json({ career: careerSchema.parse(record?.data ?? {}) });
  } catch (e) { return errorResponse(e); }
}

export async function PUT(req: NextRequest) {
  try {
    const user = await getCurrentUser(); if (!user) return fail("Unauthorized", 401);
    const data = careerSchema.parse(await req.json());
    await prisma.careerProfile.upsert({ where: { userId: user.id }, create: { userId: user.id, data }, update: { data } });
    return NextResponse.json({ ok: true });
  } catch (e) { return errorResponse(e); }
}

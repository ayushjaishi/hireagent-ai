import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { errorResponse, fail } from "@/lib/http";
import { analyzeProfile } from "@/lib/profile";

export async function POST() {
  try {
    const user = await getCurrentUser(); if (!user) return fail("Unauthorized", 401);
    const profile = await prisma.profile.findUnique({ where: { userId: user.id } });
    if (!profile) return fail("Upload your CV first.");
    await analyzeProfile(user.id, profile.resumeText);
    return NextResponse.json({ ok: true });
  } catch (e) { return errorResponse(e); }
}

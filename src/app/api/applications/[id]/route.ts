import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { errorResponse, fail } from "@/lib/http";

const schema = z.object({
  status: z.enum(["SAVED", "APPLIED", "INTERVIEW", "OFFER", "REJECTED"]).optional(),
  notes: z.string().max(10000).optional(),
  followUpAt: z.union([z.literal(""), z.string().date()]).optional(),
  coverLetter: z.string().max(30000).optional(),
  tailoredResume: z.string().max(50000).optional()
});

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getCurrentUser(); if (!user) return fail("Unauthorized", 401);
    const { id } = await params;
    const { followUpAt, ...data } = schema.parse(await req.json());
    const existing = await prisma.application.findFirst({ where: { id, userId: user.id } });
    if (!existing) return fail("Application not found.", 404);
    const application = await prisma.application.update({
      where: { id },
      data: {
        ...data,
        ...(followUpAt !== undefined ? { followUpAt: followUpAt ? new Date(followUpAt) : null } : {}),
        ...(data.status === "APPLIED" && !existing.appliedAt ? { appliedAt: new Date() } : {})
      }
    });
    return NextResponse.json({ application });
  } catch (e) { return errorResponse(e); }
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getCurrentUser(); if (!user) return fail("Unauthorized", 401);
    const { id } = await params;
    const { count } = await prisma.application.deleteMany({ where: { id, userId: user.id } });
    return count ? NextResponse.json({ ok: true }) : fail("Application not found.", 404);
  } catch (e) { return errorResponse(e); }
}

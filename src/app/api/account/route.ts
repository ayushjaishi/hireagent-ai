import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { errorResponse, fail } from "@/lib/http";

const schema = z.object({
  name: z.string().trim().min(2, "Enter your full name.").optional(),
  currentPassword: z.string().optional(),
  newPassword: z.string().min(8, "New password must be at least 8 characters.").optional()
});

export async function PATCH(req: NextRequest) {
  try {
    const user = await getCurrentUser(); if (!user) return fail("Unauthorized", 401);
    const { name, currentPassword, newPassword } = schema.parse(await req.json());
    let passwordHash: string | undefined;
    if (newPassword) {
      const record = await prisma.user.findUniqueOrThrow({ where: { id: user.id } });
      if (!currentPassword || !(await bcrypt.compare(currentPassword, record.passwordHash))) return fail("Current password is incorrect.");
      passwordHash = await bcrypt.hash(newPassword, 12);
    }
    await prisma.user.update({ where: { id: user.id }, data: { name, passwordHash } });
    return NextResponse.json({ ok: true });
  } catch (e) { return errorResponse(e); }
}

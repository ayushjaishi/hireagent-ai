import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { destroySession } from "@/lib/auth";
import { errorResponse, fail } from "@/lib/http";

const schema = z.object({
  name: z.string().trim().min(2, "Enter your full name."),
  email: z.string().trim().email("Enter a valid email address."),
  password: z.string().min(8, "Password must be at least 8 characters.")
});

export async function POST(req: NextRequest) {
  try {
    const data = schema.parse(await req.json());
    const email = data.email.toLowerCase();
    if (await prisma.user.findUnique({ where: { email } })) return fail("An account with this email already exists. Please sign in.", 409);
    await prisma.user.create({ data: { name: data.name, email, passwordHash: await bcrypt.hash(data.password, 12) } });
    // Creating an account never signs you in; any older session is cleared too.
    await destroySession();
    return NextResponse.json({ ok: true, email });
  } catch (e) { return errorResponse(e); }
}

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { errorResponse, fail } from "@/lib/http";

const schema = z.object({
  title: z.string().trim().min(1, "Job title is required."),
  company: z.string().trim().min(1, "Company is required."),
  location: z.string().trim().optional(),
  source: z.enum(["Manual", "Adzuna"]).optional(),
  url: z.union([z.literal(""), z.string().trim().regex(/^https?:\/\//i, "Job URL must start with http:// or https://")]).optional(),
  description: z.string().trim().min(1, "Job description is required.").max(30000, "Job description is too long (30,000 character limit).")
});

export async function GET() {
  const user = await getCurrentUser(); if (!user) return fail("Unauthorized", 401);
  const jobs = await prisma.job.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" } });
  return NextResponse.json({ jobs });
}

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser(); if (!user) return fail("Unauthorized", 401);
    const data = schema.parse(await req.json());
    const job = await prisma.job.create({ data: { ...data, location: data.location || null, url: data.url || null, userId: user.id } });
    return NextResponse.json({ job });
  } catch (e) { return errorResponse(e); }
}

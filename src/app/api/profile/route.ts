import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { errorResponse, fail } from "@/lib/http";
import { analyzeProfile } from "@/lib/profile";
import pdf from "pdf-parse";
import mammoth from "mammoth";

export const runtime = "nodejs";

export async function GET() {
  const user = await getCurrentUser(); if (!user) return fail("Unauthorized", 401);
  const profile = await prisma.profile.findUnique({ where: { userId: user.id }, select: { fileName: true, resumeText: true, skills: true, summary: true, experience: true, updatedAt: true } });
  return NextResponse.json({ profile });
}

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser(); if (!user) return fail("Unauthorized", 401);
    const file = (await req.formData()).get("file");
    if (!(file instanceof File)) return fail("Please select a CV file.");
    if (file.size > 5 * 1024 * 1024) return fail("Maximum file size is 5 MB.");
    const name = file.name.toLowerCase();
    const buffer = Buffer.from(await file.arrayBuffer());
    let resumeText = "";
    try {
      if (name.endsWith(".pdf")) resumeText = (await pdf(buffer)).text;
      else if (name.endsWith(".docx")) resumeText = (await mammoth.extractRawText({ buffer })).value;
      else if (name.endsWith(".txt")) resumeText = buffer.toString("utf8");
      else return fail("Supported formats: PDF, DOCX, TXT.");
    } catch {
      return fail("This file could not be opened. It may be damaged or password protected.");
    }
    resumeText = resumeText.replace(/\0/g, "").trim();
    if (resumeText.length < 80) return fail("Could not extract enough text from this file. Try a text-based PDF or DOCX.");

    // Save the CV first, so it is kept even if the AI service is unavailable.
    const data = { resumeText, fileName: file.name, skills: [], experience: [], summary: "" };
    await prisma.profile.upsert({ where: { userId: user.id }, create: { userId: user.id, ...data }, update: data });
    try {
      await analyzeProfile(user.id, resumeText);
    } catch (e) {
      const reason = e instanceof Error ? e.message : "AI analysis failed.";
      return NextResponse.json({ warning: `Your CV is saved. ${reason}` });
    }
    return NextResponse.json({ ok: true });
  } catch (e) { return errorResponse(e); }
}

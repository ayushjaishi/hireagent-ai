import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { askJson } from "@/lib/ai";
import { errorResponse, fail } from "@/lib/http";

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getCurrentUser(); if (!user) return fail("Unauthorized", 401);
    const { id } = await params;
    const app = await prisma.application.findFirst({ where: { id, userId: user.id }, include: { job: true } });
    const profile = await prisma.profile.findUnique({ where: { userId: user.id } });
    if (!app) return fail("Application not found.", 404);
    if (!profile) return fail("Upload your CV before generating interview questions.");
    const result = await askJson<{ questions?: { question?: string; tip?: string }[] }>(
      "You are an interview coach. Return JSON with questions: an array of 8 objects, each with question and tip. Mix technical and behavioural questions relevant to the job. Tips may only refer to experience actually present in the resume.",
      `RESUME:\n${profile.resumeText.slice(0, 14000)}\n\nJOB TITLE: ${app.job.title}\nCOMPANY: ${app.job.company}\nJOB DESCRIPTION:\n${app.job.description.slice(0, 12000)}`
    );
    const questions = (result.questions || []).filter(q => typeof q.question === "string").map(q => ({ question: q.question, tip: typeof q.tip === "string" ? q.tip : "" }));
    if (!questions.length) return fail("The AI did not return any questions. Please try again.", 503);
    return NextResponse.json({ questions });
  } catch (e) { return errorResponse(e); }
}

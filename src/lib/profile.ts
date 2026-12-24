import { askJson } from "@/lib/ai";
import { prisma } from "@/lib/prisma";

/** Extracts skills, experience and a summary from the stored CV text. */
export async function analyzeProfile(userId: string, resumeText: string) {
  const extracted = await askJson<{ skills?: unknown; experience?: unknown; summary?: unknown }>(
    "You are a resume parser. Extract only facts explicitly present in the resume. Never infer missing qualifications. Return JSON with skills (string array), experience (array of objects with role, company, dates, bullets where available), and a concise factual summary.",
    `Parse this resume text:\n${resumeText.slice(0, 24000)}`
  );
  await prisma.profile.update({
    where: { userId },
    data: {
      skills: Array.isArray(extracted.skills) ? extracted.skills.filter((s): s is string => typeof s === "string") : [],
      experience: Array.isArray(extracted.experience) ? (extracted.experience as object[]) : [],
      summary: typeof extracted.summary === "string" ? extracted.summary : ""
    }
  });
}

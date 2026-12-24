import type { Career } from "@/lib/career";
import type { SearchState } from "./Search";

export type Job = { id: string; title: string; company: string; location: string | null; description: string; url: string | null; createdAt: string };
export type Application = {
  id: string; status: string; matchScore: number | null; matchReasons: string[] | null; skillGaps: string[] | null;
  coverLetter: string | null; tailoredResume: string | null; notes: string | null; followUpAt: string | null; appliedAt: string | null; job: Job;
};
export type Experience = { role?: string; company?: string; dates?: string; bullets?: string[] };
export type Profile = { fileName: string; resumeText: string; skills: string[]; experience: Experience[]; summary: string | null; updatedAt: string };
export type User = { name: string; email: string };
export type Question = { question: string; tip: string };

export const statuses = ["SAVED", "APPLIED", "INTERVIEW", "OFFER", "REJECTED"] as const;
export const statusLabel: Record<string, string> = { SAVED: "Saved", APPLIED: "Applied", INTERVIEW: "Interview", OFFER: "Offer", REJECTED: "Rejected" };

export async function api<T = any>(path: string, method = "GET", body?: unknown): Promise<T> {
  const isForm = body instanceof FormData;
  const res = await fetch(path, {
    method,
    headers: body && !isForm ? { "Content-Type": "application/json" } : undefined,
    body: isForm ? body : body ? JSON.stringify(body) : undefined
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Request failed. Please try again.");
  return data as T;
}

/** Runs an action, shows progress and errors, then reloads the workspace. */
export type Run = (label: string, action: () => Promise<string | void>) => Promise<void>;
export type Ctx = {
  user: User; profile: Profile | null; jobs: Job[]; apps: Application[]; busy: boolean; run: Run; go: (page: string) => void;
  career: Career; search: SearchState; setSearch: (s: SearchState) => void;
};

export function download(name: string, text: string) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
  link.download = name.replace(/[^\p{L}\p{N} ._-]/gu, "").trim() || "document.txt";
  link.click();
  URL.revokeObjectURL(link.href);
}

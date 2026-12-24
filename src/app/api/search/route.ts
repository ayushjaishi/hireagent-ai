import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { errorResponse, fail } from "@/lib/http";
import { experienceRange } from "@/lib/career";

type AdzunaJob = { id: string; title?: string; description?: string; redirect_url?: string; created?: string; company?: { display_name?: string }; location?: { display_name?: string }; salary_min?: number; salary_max?: number; salary_is_predicted?: string | number };

const clean = (s = "") => s.replace(/<[^>]*>/g, "").trim();

export async function GET(req: NextRequest) {
  try {
    const user = await getCurrentUser(); if (!user) return fail("Unauthorized", 401);
    const { ADZUNA_APP_ID: id, ADZUNA_APP_KEY: key } = process.env;
    if (!id || !key) return fail("Live job listings are not set up yet. Add ADZUNA_APP_ID and ADZUNA_APP_KEY to your .env file, then restart the app.", 503);

    const q = req.nextUrl.searchParams;
    const page = Math.min(20, Math.max(1, Number(q.get("page")) || 1));
    const base = process.env.ADZUNA_BASE_URL || "https://api.adzuna.com/v1/api";
    const url = new URL(`${base}/jobs/${process.env.ADZUNA_COUNTRY || "in"}/search/${page}`);
    url.searchParams.set("app_id", id);
    url.searchParams.set("app_key", key);
    url.searchParams.set("results_per_page", "50");
    for (const name of ["what", "what_or", "where"]) {
      const value = q.get(name)?.trim().slice(0, 200);
      if (value) url.searchParams.set(name, value);
    }
    if (q.get("sort") === "date") url.searchParams.set("sort_by", "date");

    const res = await fetch(url, { headers: { Accept: "application/json" }, signal: AbortSignal.timeout(15000), cache: "no-store" }).catch(() => null);
    if (!res) return fail("Could not reach the job service. Check your internet connection.", 503);
    if (res.status === 401 || res.status === 403) return fail("The job service rejected your Adzuna ID or key.", 503);
    if (res.status === 429) return fail("Job search limit reached. Try again later.", 503);
    if (!res.ok) return fail("The job service returned an error. Please try again.", 503);
    const data = await res.json() as { results?: AdzunaJob[]; count?: number };

    const jobs = (data.results || []).map(j => {
      const title = clean(j.title), description = clean(j.description);
      return {
        id: String(j.id), title, description,
        company: j.company?.display_name || "Company not named",
        location: j.location?.display_name || "",
        url: j.redirect_url || "",
        created: j.created || "",
        experience: experienceRange(`${title} ${description}`),
        salaryMin: Number(j.salary_is_predicted) ? null : j.salary_min ?? null,
        salaryMax: Number(j.salary_is_predicted) ? null : j.salary_max ?? null
      };
    });
    return NextResponse.json({ jobs, total: data.count ?? jobs.length });
  } catch (e) { return errorResponse(e); }
}

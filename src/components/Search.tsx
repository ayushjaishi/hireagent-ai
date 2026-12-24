"use client";

import { useState } from "react";
import { ExternalLink } from "lucide-react";
import { detectSkills, hasSkill } from "@/lib/career";
import { api, type Ctx } from "./shared";

export type Listing = { id: string; title: string; description: string; company: string; location: string; url: string; created: string; experience: [number, number] | null; salaryMin: number | null; salaryMax: number | null };
export type SearchState = { what: string; where: string; years: string; strict: boolean; sort: string; company: string; page: number; mode: "search" | "recommended"; jobs: Listing[] | null; total: number };

export function initialSearch(ctx: Pick<Ctx, "career">): SearchState {
  const c = ctx.career.career;
  return { what: c.role || "", where: (c.locations || "").split(",")[0].trim(), years: c.experience || "", strict: false, sort: "relevance", company: "", page: 1, mode: "search", jobs: null, total: 0 };
}

export default function Search({ ctx }: { ctx: Ctx }) {
  const { search: s, setSearch, career, profile, busy, run } = ctx;
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const skills = career.keySkills.length ? career.keySkills : profile?.skills.length ? profile.skills : detectSkills(profile?.resumeText || "");
  const set = (patch: Partial<SearchState>) => setSearch({ ...s, ...patch });

  async function find(mode: SearchState["mode"], page = 1) {
    setError("");
    const params = new URLSearchParams({ where: s.where, sort: s.sort, page: String(page) });
    if (mode === "search") params.set("what", s.what);
    else {
      const role = career.career.role || career.employment[0]?.designation;
      if (role) params.set("what", role);
      else if (skills.length) params.set("what_or", skills.slice(0, 6).join(" "));
      else return setError("Upload your resume and add key skills or a preferred role in My profile first.");
    }
    setLoading(true);
    try {
      const data = await api<{ jobs: Listing[]; total: number }>(`/api/search?${params}`);
      set({ mode, page, company: "", jobs: data.jobs, total: data.total });
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  }

  const years = s.years === "" ? null : Number(s.years);
  const matched = (j: Listing) => skills.filter(k => hasSkill(`${j.title} ${j.description}`, k));
  const fitting = (s.jobs || []).filter(j => years === null || (j.experience ? years >= j.experience[0] && years <= j.experience[1] : !s.strict));
  const counts = Object.entries(fitting.reduce<Record<string, number>>((m, j) => { if (j.company !== "Company not named") m[j.company] = (m[j.company] || 0) + 1; return m; }, {})).sort((a, b) => b[1] - a[1]).slice(0, 10);
  const shown = fitting.filter(j => !s.company || j.company === s.company);
  if (s.mode === "recommended") shown.sort((a, b) => matched(b).length - matched(a).length);

  const track = (j: Listing) => run("Saving…", async () => {
    let job = ctx.jobs.find(x => x.url === j.url);
    if (!job) job = (await api("/api/jobs", "POST", { title: j.title, company: j.company, location: j.location, url: j.url, description: j.description || j.title, source: "Adzuna" })).job;
    await api("/api/applications", "POST", { jobId: job!.id });
    return "Added to your tracker.";
  });

  return <>
    <section className="panel">
      <form className="filters" onSubmit={e => { e.preventDefault(); find("search"); }}>
        <label>Job title, skill or company<input value={s.what} onChange={e => set({ what: e.target.value })} placeholder="React developer" /></label>
        <label>City or place<input value={s.where} onChange={e => set({ where: e.target.value })} placeholder="Bangalore" /></label>
        <label>Your experience<select value={s.years} onChange={e => set({ years: e.target.value })}><option value="">Any</option>{Array.from({ length: 21 }, (_, i) => <option key={i} value={i}>{i === 0 ? "Fresher" : `${i} year${i > 1 ? "s" : ""}`}</option>)}</select></label>
        <label>Sort by<select value={s.sort} onChange={e => set({ sort: e.target.value })}><option value="relevance">Relevance</option><option value="date">Newest</option></select></label>
        <button className="primary" disabled={loading}>Search jobs</button>
      </form>
      <div className="actions"><button className="secondary" disabled={loading} onClick={() => find("recommended")}>Recommended for my profile</button>
        <label className="check"><input type="checkbox" checked={s.strict} onChange={e => set({ strict: e.target.checked })} />Only jobs that state experience</label></div>
    </section>

    {error && <p className="alert error" role="alert">{error}</p>}
    {loading && <p className="alert working">Searching jobs…</p>}

    {s.jobs && !loading && <>
      {counts.length > 0 && <section className="panel"><h3>Companies hiring in these results</h3><div className="chips">{counts.map(([name, n]) => <button key={name} className={`chip ${s.company === name ? "on" : ""}`} onClick={() => set({ company: s.company === name ? "" : name })}>{name} ({n})</button>)}</div></section>}
      <div className="list-head"><p className="muted">Showing {shown.length} of {s.jobs.length} jobs on page {s.page} ({s.total.toLocaleString()} found)</p>
        <a className="adzuna" href="https://www.adzuna.in" target="_blank" rel="noreferrer">Jobs by <b>Adzuna</b></a></div>
      {!shown.length && <div className="empty"><p>No jobs on this page match. Try another city, title or experience.</p></div>}
      {shown.map(j => { const hits = matched(j); const saved = ctx.apps.some(a => a.job.url === j.url); return <article className="card" key={j.id}>
        <b>{j.title}</b><span className="muted">{j.company} · {j.location}</span>
        <span className="meta">{j.experience ? j.experience[1] === 40 ? `${j.experience[0]}+ years` : `${j.experience[0]}–${j.experience[1]} years` : "Experience not stated"}
          {j.salaryMin ? ` · ₹${j.salaryMin.toLocaleString("en-IN")}${j.salaryMax && j.salaryMax !== j.salaryMin ? `–${j.salaryMax.toLocaleString("en-IN")}` : ""}` : ""}
          {j.created ? ` · Posted ${new Date(j.created).toLocaleDateString()}` : ""}</span>
        <p>{j.description}</p>
        {hits.length > 0 && <div className="chips">{hits.map(h => <span key={h}>{h}</span>)}</div>}
        <div className="actions">{/^https?:\/\//i.test(j.url) && <a className="primary" href={j.url} target="_blank" rel="noreferrer">View and apply<ExternalLink size={13} /></a>}
          <button className="secondary" disabled={busy || saved} onClick={() => track(j)}>{saved ? "Saved" : "Save to tracker"}</button></div>
      </article>; })}
      <div className="actions">{s.page > 1 && <button className="secondary" onClick={() => find(s.mode, s.page - 1)}>Previous</button>}
        {s.page < 20 && s.page * 50 < s.total && <button className="secondary" onClick={() => find(s.mode, s.page + 1)}>Next page</button>}</div>
    </>}
  </>;
}

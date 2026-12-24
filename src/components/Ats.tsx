"use client";

import { useCallback, useEffect, useState } from "react";
import { ExternalLink } from "lucide-react";
import { atsReport, keywordMatch } from "@/lib/ats";
import { detectSkills, hasSkill } from "@/lib/career";
import { api, type Ctx, type Profile } from "./shared";
import { initialSearch, type Listing } from "./Search";

export function AtsScore({ ctx, profile }: { ctx: Ctx; profile: Profile }) {
  const [advert, setAdvert] = useState("");
  const { score, checks } = atsReport(profile.resumeText, profile.fileName);
  const match = keywordMatch(profile.resumeText, advert);
  const fixes = checks.filter(c => c.earned < c.points);
  return <section className="panel">
    <div className="panel-head"><h3>ATS score</h3><span className="score">{score}/100</span></div>
    <div className="progress"><i style={{ width: `${score}%` }} /></div>
    <p className="muted">An estimate from the text of your CV. Every company&apos;s screening software is different, and layout (columns, tables, images) is not checked.</p>
    {fixes.length > 0 && <><h4>What to improve</h4><ul>{fixes.map(c => <li key={c.label}><b>{c.label}</b> ({c.earned}/{c.points}): {c.tip}</li>)}</ul></>}
    <details><summary>Check against a job description</summary>
      {ctx.jobs.length > 0 && <select aria-label="Saved job" defaultValue="" onChange={e => setAdvert(ctx.jobs.find(j => j.id === e.target.value)?.description || "")}>
        <option value="">Choose a saved job, or paste below</option>{ctx.jobs.map(j => <option key={j.id} value={j.id}>{j.title} · {j.company}</option>)}</select>}
      <textarea rows={6} aria-label="Job description" placeholder="Paste a job description" value={advert} onChange={e => setAdvert(e.target.value)} />
      {advert.trim() && (match.percent === null ? <p className="muted">No recognised skills found in this description.</p> : <>
        <p><b>{match.percent}% of the recognised skills are in your CV.</b></p>
        <p>Found: {match.found.join(", ") || "none"}</p><p>Missing: {match.missing.join(", ") || "none"}</p>
        {match.missing.length > 0 && <p className="muted">Add a missing skill only if you really have it.</p>}</>)}
    </details>
  </section>;
}

export function CvCompanies({ ctx, profile }: { ctx: Ctx; profile: Profile }) {
  const skills = Array.from(new Set([...ctx.career.keySkills, ...detectSkills(profile.resumeText), ...profile.skills]));
  const query = skills.slice(0, 8).join(" ");
  const city = initialSearch(ctx).where;
  const [jobs, setJobs] = useState<Listing[] | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    if (!query) return;
    setJobs(null); setError("");
    try { setJobs((await api<{ jobs: Listing[] }>(`/api/search?${new URLSearchParams({ what_or: query, where: city })}`)).jobs); }
    catch (e) { setError((e as Error).message); }
  }, [query, city]);
  useEffect(() => { load(); }, [load]);

  const companies = new Map<string, { jobs: Listing[]; skills: Set<string> }>();
  for (const job of jobs || []) {
    const hits = skills.filter(s => hasSkill(`${job.title} ${job.description}`, s));
    if (!hits.length || job.company === "Company not named") continue;
    const entry = companies.get(job.company) || { jobs: [], skills: new Set<string>() };
    entry.jobs.push(job); hits.forEach(h => entry.skills.add(h)); companies.set(job.company, entry);
  }
  const top = [...companies].sort((a, b) => b[1].skills.size - a[1].skills.size || b[1].jobs.length - a[1].jobs.length).slice(0, 8);

  return <section className="panel">
    <div className="panel-head"><h3>Companies hiring for your CV{city && ` in ${city}`}</h3>{query && <button className="link" onClick={load}>Refresh</button>}</div>
    {!query ? <p className="muted">No recognised skills were found in your CV. Add key skills under My profile.</p>
      : error ? <p className="muted" role="alert">{error}</p>
      : !jobs ? <p className="muted">Looking for openings…</p>
      : !top.length ? <p className="muted">No matching openings found right now.</p>
      : <>{top.map(([name, c]) => <div className="experience" key={name}><b>{name}</b><small>Matches: {[...c.skills].join(", ")}</small>
        {c.jobs.slice(0, 2).map(j => /^https?:\/\//i.test(j.url) && <a className="job-link" key={j.id} href={j.url} target="_blank" rel="noreferrer">{j.title}<ExternalLink size={12} /></a>)}</div>)}
        <a className="adzuna" href="https://www.adzuna.in" target="_blank" rel="noreferrer">Jobs by <b>Adzuna</b></a></>}
  </section>;
}

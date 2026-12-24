"use client";

import { useState } from "react";
import { ExternalLink, Trash2 } from "lucide-react";
import { api, type Ctx } from "./shared";

const blank = { title: "", company: "", location: "", url: "", description: "" };

export default function Jobs({ ctx }: { ctx: Ctx }) {
  const { jobs, apps, run, busy, go } = ctx;
  const [form, setForm] = useState(blank);
  const [filter, setFilter] = useState("");
  const shown = jobs.filter(j => `${j.title} ${j.company} ${j.location}`.toLowerCase().includes(filter.toLowerCase()));
  const field = (key: keyof typeof blank) => ({ value: form[key], onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm({ ...form, [key]: e.target.value }) });

  return <>
    <div className="grid-2">
      <section className="panel"><h3>Add a job</h3>
        <form className="form" onSubmit={e => { e.preventDefault(); run("Adding job…", async () => { await api("/api/jobs", "POST", form); setForm(blank); return "Job added."; }); }}>
          <label>Job title<input required {...field("title")} /></label>
          <label>Company<input required {...field("company")} /></label>
          <label>Location<input {...field("location")} /></label>
          <label>Job link (optional)<input type="url" placeholder="https://" {...field("url")} /></label>
          <label>Job description<textarea required rows={7} placeholder="Paste the full description" {...field("description")} /></label>
          <button className="primary" disabled={busy}>Add job</button>
        </form>
      </section>
      <section><div className="list-head"><h3>Saved jobs ({jobs.length})</h3><input aria-label="Filter saved jobs" placeholder="Filter" value={filter} onChange={e => setFilter(e.target.value)} /></div>
        {!shown.length && <div className="empty"><p>{jobs.length ? "No jobs match that filter." : "No jobs yet."}</p></div>}
        {shown.map(j => { const tracked = apps.some(a => a.job.id === j.id); return <article className="card" key={j.id}>
          <b>{j.title}</b><span className="muted">{j.company} · {j.location || "Location not given"}</span>
          <div className="actions">
            {tracked ? <button className="secondary" onClick={() => go("Tracker")}>In tracker</button>
              : <button className="primary" disabled={busy} onClick={() => run("Saving…", async () => { await api("/api/applications", "POST", { jobId: j.id }); return "Added to your tracker."; })}>Track job</button>}
            {j.url && /^https?:\/\//i.test(j.url) && <a className="secondary" href={j.url} target="_blank" rel="noreferrer">Open<ExternalLink size={13} /></a>}
            <button className="icon" aria-label={`Delete ${j.title}`} disabled={busy} onClick={() => { if (confirm(`Delete "${j.title}" and its application record?`)) run("Deleting…", async () => { await api(`/api/jobs/${j.id}`, "DELETE"); return "Job deleted."; }); }}><Trash2 size={15} /></button>
          </div></article>; })}
      </section>
    </div>
  </>;
}

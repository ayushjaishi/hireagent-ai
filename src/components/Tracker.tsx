"use client";

import { useState } from "react";
import { api, statuses, statusLabel, type Application, type Ctx } from "./shared";
import { Empty } from "./ui";

export default function Tracker({ ctx }: { ctx: Ctx }) {
  const [filter, setFilter] = useState("ALL");
  if (!ctx.apps.length) return <Empty title="Nothing to track yet" text="Add a job and press Track job." action="Go to Jobs" onAction={() => ctx.go("Jobs")} />;
  const shown = ctx.apps.filter(a => filter === "ALL" || a.status === filter);
  return <>
    <div className="tabs">{["ALL", ...statuses].map(s => <button key={s} className={filter === s ? "active" : ""} onClick={() => setFilter(s)}>
      {s === "ALL" ? "All" : statusLabel[s]} ({s === "ALL" ? ctx.apps.length : ctx.apps.filter(a => a.status === s).length})</button>)}</div>
    {!shown.length && <div className="empty"><p>No applications with this status.</p></div>}
    {shown.map(a => <Item key={a.id} ctx={ctx} app={a} />)}
  </>;
}

function Item({ ctx, app }: { ctx: Ctx; app: Application }) {
  const [notes, setNotes] = useState(app.notes || "");
  const save = (data: object) => ctx.run("Saving…", async () => { await api(`/api/applications/${app.id}`, "PATCH", data); return "Saved."; });
  return <section className="panel">
    <div className="panel-head"><div><h3>{app.job.title}</h3><p className="muted">{app.job.company} · {app.job.location || "Location not given"}{app.appliedAt && ` · Applied ${new Date(app.appliedAt).toLocaleDateString()}`}</p></div>
      {app.matchScore !== null && <span className="score">{app.matchScore}%</span>}</div>
    <div className="track-fields">
      <label>Status<select value={app.status} disabled={ctx.busy} onChange={e => save({ status: e.target.value })}>{statuses.map(s => <option key={s} value={s}>{statusLabel[s]}</option>)}</select></label>
      <label>Follow up on<input type="date" value={app.followUpAt?.slice(0, 10) || ""} onChange={e => save({ followUpAt: e.target.value })} /></label>
      <label className="wide">Notes<input value={notes} onChange={e => setNotes(e.target.value)} placeholder="Recruiter name, next step…" /></label>
    </div>
    <div className="actions">
      <button className="secondary" disabled={ctx.busy || notes === (app.notes || "")} onClick={() => save({ notes })}>Save notes</button>
      <button className="link danger" disabled={ctx.busy} onClick={() => { if (confirm("Remove this application from the tracker? Its drafts and notes are deleted.")) ctx.run("Removing…", async () => { await api(`/api/applications/${app.id}`, "DELETE"); return "Removed."; }); }}>Remove</button>
    </div>
  </section>;
}

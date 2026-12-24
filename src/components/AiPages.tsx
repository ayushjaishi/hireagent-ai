"use client";

import { useEffect, useState } from "react";
import { api, download, type Application, type Ctx, type Question } from "./shared";
import { Empty } from "./ui";

/** Shows what is missing before an AI tool can be used. */
function needs(ctx: Ctx) {
  if (!ctx.profile) return <Empty title="Upload your CV first" text="The AI compares your CV with each job." action="Go to Resume" onAction={() => ctx.go("Resume")} />;
  if (!ctx.apps.length) return <Empty title="Track a job first" text="Add a job and press Track job." action="Go to Jobs" onAction={() => ctx.go("Jobs")} />;
  return null;
}

export function Matching({ ctx }: { ctx: Ctx }) {
  return needs(ctx) || <>{ctx.apps.map(a => <section className="panel" key={a.id}>
    <div className="panel-head"><div><h3>{a.job.title}</h3><p className="muted">{a.job.company}</p></div>
      <div className="actions">{a.matchScore !== null && <span className="score">{a.matchScore}%</span>}
        <button className="primary" disabled={ctx.busy} onClick={() => ctx.run("Comparing your CV with the job…", async () => { await api(`/api/applications/${a.id}/match`, "POST"); return "Match analysis complete."; })}>{a.matchScore === null ? "Analyze match" : "Analyze again"}</button></div></div>
    {a.matchScore !== null && <div className="grid-2 flush"><div><h4>Why</h4><ul>{a.matchReasons?.map((r, i) => <li key={i}>{String(r)}</li>)}</ul></div>
      <div><h4>Skill gaps</h4><ul>{a.skillGaps?.map((r, i) => <li key={i}>{String(r)}</li>)}</ul></div></div>}
  </section>)}<p className="muted">Scores are AI estimates, not a prediction of hiring.</p></>;
}

export function Documents({ ctx }: { ctx: Ctx }) {
  const [id, setId] = useState("");
  const [kind, setKind] = useState<"coverLetter" | "tailoredResume">("coverLetter");
  const app = ctx.apps.find(a => a.id === id) || ctx.apps[0];
  return needs(ctx) || <section className="panel">
    <div className="toolbar"><select aria-label="Job" value={app.id} onChange={e => setId(e.target.value)}>{ctx.apps.map(a => <option key={a.id} value={a.id}>{a.job.title} · {a.job.company}</option>)}</select>
      <div className="tabs">{([["coverLetter", "Cover letter"], ["tailoredResume", "Tailored CV"]] as const).map(([k, label]) => <button key={k} className={kind === k ? "active" : ""} onClick={() => setKind(k)}>{label}</button>)}</div></div>
    <Editor key={`${app.id}-${kind}-${app[kind] ?? ""}`} ctx={ctx} app={app} kind={kind} />
  </section>;
}

function Editor({ ctx, app, kind }: { ctx: Ctx; app: Application; kind: "coverLetter" | "tailoredResume" }) {
  const [text, setText] = useState(app[kind] || "");
  const label = kind === "coverLetter" ? "Cover letter" : "Tailored CV";
  const generate = () => {
    if (app[kind] && !confirm("Replace the current draft with a new one?")) return;
    ctx.run(`Writing your ${label.toLowerCase()}…`, async () => {
      await api(`/api/applications/${app.id}/${kind === "coverLetter" ? "cover-letter" : "tailor"}`, "POST");
      return "Draft ready. Review it before you send it.";
    });
  };
  return <>
    <textarea className="editor" rows={18} aria-label={label} value={text} onChange={e => setText(e.target.value)} placeholder="Generate a draft with AI, or write your own here." />
    <div className="actions">
      <button className="primary" disabled={ctx.busy} onClick={generate}>{app[kind] ? "Regenerate" : "Generate with AI"}</button>
      <button className="secondary" disabled={ctx.busy || text === (app[kind] || "")} onClick={() => ctx.run("Saving…", async () => { await api(`/api/applications/${app.id}`, "PATCH", { [kind]: text }); return "Saved."; })}>Save</button>
      <button className="secondary" disabled={!text} onClick={() => navigator.clipboard.writeText(text)}>Copy</button>
      <button className="secondary" disabled={!text} onClick={() => download(`${label} ${app.job.company}.txt`, text)}>Download</button>
    </div>
  </>;
}

export function Interview({ ctx }: { ctx: Ctx }) {
  const [id, setId] = useState("");
  const [sets, setSets] = useState<Record<string, Question[]>>({});
  const app = ctx.apps.find(a => a.id === id) || ctx.apps[0];
  useEffect(() => { if (app && !id) setId(app.id); }, [app, id]);
  const questions = app ? sets[app.id] : undefined;
  return needs(ctx) || <>
    <section className="panel"><div className="toolbar"><select aria-label="Job" value={app.id} onChange={e => setId(e.target.value)}>{ctx.apps.map(a => <option key={a.id} value={a.id}>{a.job.title} · {a.job.company}</option>)}</select>
      <button className="primary" disabled={ctx.busy} onClick={() => ctx.run("Preparing questions…", async () => {
        const data = await api<{ questions: Question[] }>(`/api/applications/${app.id}/interview`, "POST");
        setSets(s => ({ ...s, [app.id]: data.questions }));
      })}>Generate questions</button></div>
      <p className="muted">Practice answers are for your own rehearsal and are not saved.</p></section>
    {questions?.map((q, i) => <section className="panel" key={`${app.id}-${i}-${q.question}`}><h4>{i + 1}. {q.question}</h4>
      {q.tip && <details><summary>Show tip</summary><p>{q.tip}</p></details>}
      <textarea rows={3} aria-label={`Practice answer ${i + 1}`} placeholder="Practise your answer" /></section>)}
  </>;
}

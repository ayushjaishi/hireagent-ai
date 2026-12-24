import { ArrowRight, Check } from "lucide-react";
import { statuses, statusLabel, type Ctx } from "./shared";
import { UploadButton } from "./ui";
import { completion } from "@/lib/career";

export default function Overview({ ctx }: { ctx: Ctx }) {
  const { user, profile, jobs, apps, go } = ctx;
  const scored = apps.filter(a => a.matchScore !== null);
  const average = scored.length ? `${Math.round(scored.reduce((n, a) => n + a.matchScore!, 0) / scored.length)}%` : "—";
  const applied = apps.filter(a => a.status !== "SAVED").length;
  const followUps = apps.filter(a => a.followUpAt).sort((a, b) => a.followUpAt!.localeCompare(b.followUpAt!));
  const steps = [
    { done: !!profile, text: "Upload your CV", page: "Resume" },
    { done: jobs.length > 0, text: "Save a job you are interested in", page: "Search" },
    { done: scored.length > 0, text: "Check how well you match it", page: "Matching" },
    { done: apps.some(a => a.coverLetter || a.tailoredResume), text: "Draft a cover letter or tailored CV", page: "Documents" },
    { done: applied > 0, text: "Mark your first application as applied", page: "Tracker" }
  ];
  const strength = completion(ctx.career, !!profile).percent;
  const done = steps.filter(s => s.done).length;

  return <>
    <div className="page-intro"><div><h2>Good to see you, {user.name.split(" ")[0]}</h2><p className="muted">Here is where your job search stands.</p></div>
      <UploadButton ctx={ctx} label={profile ? "Replace CV" : "Upload CV"} /></div>
    <section className="panel"><div className="panel-head"><h3>Profile {strength}% complete</h3><button className="link" onClick={() => go("Profile")}>{strength < 100 ? "Complete profile" : "View profile"}</button></div>
      <div className="progress"><i style={{ width: `${strength}%` }} /></div></section>
    <section className="stats">
      {[["Saved jobs", jobs.length], ["Applications sent", applied], ["Interviews", apps.filter(a => a.status === "INTERVIEW").length], ["Average match", average]].map(([label, value]) =>
        <div className="stat" key={label}><span>{label}</span><strong>{value}</strong></div>)}
    </section>
    <div className="grid-2">
      <section className="panel">
        <h3>Getting started <small>{done} of {steps.length}</small></h3>
        <div className="progress"><i style={{ width: `${done / steps.length * 100}%` }} /></div>
        {steps.map(s => <button className={`step ${s.done ? "done" : ""}`} key={s.text} onClick={() => go(s.page)}>
          <span className="tick">{s.done && <Check size={13} />}</span>{s.text}<ArrowRight size={14} /></button>)}
      </section>
      <section className="panel">
        <h3>Pipeline</h3>
        {statuses.map(s => { const count = apps.filter(a => a.status === s).length; return <div className="bar-row" key={s}>
          <span>{statusLabel[s]}</span><div className="progress"><i style={{ width: `${apps.length ? count / apps.length * 100 : 0}%` }} /></div><b>{count}</b></div>; })}
        <h3 className="spaced">Follow-ups</h3>
        {followUps.length ? followUps.slice(0, 4).map(a => <div className="row" key={a.id}><span>{a.job.title} · {a.job.company}</span><b>{new Date(a.followUpAt!).toLocaleDateString(undefined, { day: "numeric", month: "short" })}</b></div>)
          : <p className="muted">Set a follow-up date in the Tracker and it shows here.</p>}
      </section>
    </div>
  </>;
}

"use client";

import { useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { completion, detectSkills, type Career } from "@/lib/career";
import { api, type Ctx } from "./shared";
import { UploadButton } from "./ui";

type Field = [key: string, label: string, type?: "area" | "month" | "date" | "number" | string[]];
type ListKey = "employment" | "education" | "itSkills" | "projects" | "accomplishments" | "languages";

const lists: { key: ListKey; title: string; fields: Field[] }[] = [
  { key: "employment", title: "Employment", fields: [["designation", "Designation"], ["company", "Company"], ["current", "Currently working here?", ["No", "Yes"]], ["from", "From", "month"], ["to", "To (leave blank if current)", "month"], ["description", "What you did", "area"]] },
  { key: "education", title: "Education", fields: [["degree", "Degree or class"], ["specialization", "Specialization"], ["institute", "College or school"], ["year", "Passing year", "number"], ["score", "Marks or CGPA"]] },
  { key: "itSkills", title: "IT skills", fields: [["skill", "Software or technology"], ["version", "Version"], ["lastUsed", "Last used (year)", "number"], ["experience", "Experience (years)", "number"]] },
  { key: "projects", title: "Projects", fields: [["title", "Project title"], ["client", "Client or college"], ["link", "Link"], ["description", "Details", "area"]] },
  { key: "accomplishments", title: "Accomplishments", fields: [["type", "Type", ["Certification", "Award", "Online profile", "Publication", "Patent"]], ["title", "Title"], ["link", "Link"], ["description", "Details", "area"]] },
  { key: "languages", title: "Languages", fields: [["language", "Language"], ["proficiency", "Proficiency", ["Beginner", "Proficient", "Expert"]]] }
];
const careerFields: Field[] = [["industry", "Industry"], ["role", "Preferred job role"], ["experience", "Total experience (years)", "number"], ["locations", "Preferred cities (comma separated)"], ["jobType", "Job type", ["Permanent", "Contract", "Internship"]], ["workMode", "Work mode", ["Any", "Office", "Hybrid", "Remote"]], ["salary", "Expected salary (per year)"], ["notice", "Notice period", ["Immediate", "15 days", "1 month", "2 months", "3 months"]]];
const personalFields: Field[] = [["phone", "Mobile number"], ["city", "Current city"], ["dob", "Date of birth (optional)", "date"], ["gender", "Gender (optional)", ["Female", "Male", "Other", "Prefer not to say"]], ["address", "Address (optional)", "area"]];

export default function CareerProfile({ ctx }: { ctx: Ctx }) {
  const { career, profile, user, busy } = ctx;
  const [editing, setEditing] = useState("");
  const { percent, missing } = completion(career, !!profile);

  async function save(patch: Partial<Career>) {
    let saved = false;
    await ctx.run("Saving…", async () => { await api("/api/career", "PUT", { ...career, ...patch }); saved = true; return "Profile saved."; });
    if (saved) setEditing("");
  }
  const jump = (name: string) => document.getElementById(name)?.scrollIntoView({ behavior: "smooth", block: "start" });
  const head = (name: string, label: string, icon = <Pencil size={14} />) => <div className="panel-head"><h3>{name}</h3>
    <button className="link" onClick={() => setEditing(label)}>{icon} {label.startsWith("add") ? "Add" : "Edit"}</button></div>;

  // Suggestions come from the words in the CV (plus AI results, if any).
  const have = new Set(career.keySkills.map(s => s.toLowerCase()));
  const suggestions = profile ? Array.from(new Set([...detectSkills(profile.resumeText), ...profile.skills])).filter(s => !have.has(s.toLowerCase())) : [];

  return <>
    <section className="panel">
      <div className="panel-head"><div><h3>{user.name}</h3><p className="muted">{career.headline || "Add a resume headline so recruiters know what you do"}</p></div><span className="score">{percent}%</span></div>
      <div className="progress" role="progressbar" aria-label="Profile completed" aria-valuenow={percent}><i style={{ width: `${percent}%` }} /></div>
      {missing.length ? <div className="chips">{missing.map(m => <button className="chip" key={m.name} onClick={() => jump(m.name)}>+ {m.name} ({m.weight}%)</button>)}</div> : <p className="muted">Your profile is complete.</p>}
    </section>

    <section className="panel" id="Resume"><div className="panel-head"><div><h3>Resume</h3><p className="muted">{profile ? `${profile.fileName} · updated ${new Date(profile.updatedAt).toLocaleDateString()}` : "PDF, DOCX or TXT, up to 5 MB"}</p></div>
      <UploadButton ctx={ctx} label={profile ? "Update resume" : "Upload resume"} /></div></section>

    <section className="panel" id="Resume headline">{head("Resume headline", "headline")}
      {editing === "headline" ? <TextForm value={career.headline} busy={busy} cancel={() => setEditing("")} save={v => save({ headline: v })} />
        : <p className="muted">{career.headline || "Example: Full stack developer with 2 years in React and Node.js"}</p>}</section>

    <section className="panel" id="Key skills">{head("Key skills", "skills")}
      {editing === "skills" ? <TextForm value={career.keySkills.join(", ")} hint="Separate skills with commas" busy={busy} cancel={() => setEditing("")} save={v => save({ keySkills: Array.from(new Set(v.split(",").map(s => s.trim()).filter(Boolean))) })} />
        : career.keySkills.length ? <div className="chips">{career.keySkills.map(s => <span key={s}>{s}</span>)}</div> : <p className="muted">Add at least 3 skills.</p>}
      {suggestions.length > 0 && editing !== "skills" && <><h4 className="spaced">Found in your resume (click to add)</h4><div className="chips">{suggestions.map(s => <button className="chip" disabled={busy} key={s} onClick={() => save({ keySkills: [...career.keySkills, s] })}>+ {s}</button>)}</div></>}
    </section>

    {lists.slice(0, 4).map(l => <List key={l.key} list={l} career={career} busy={busy} editing={editing} setEditing={setEditing} save={save} />)}

    <section className="panel" id="Profile summary">{head("Profile summary", "summary")}
      {editing === "summary" ? <TextForm value={career.summary || ""} hint="At least 50 characters" busy={busy} cancel={() => setEditing("")} save={v => save({ summary: v })} />
        : <p className="muted pre">{career.summary || "Describe your experience, strengths and goals in a few lines."}</p>}
      {!career.summary && profile?.summary && editing !== "summary" && <button className="secondary" disabled={busy} onClick={() => save({ summary: profile.summary! })}>Use summary from resume analysis</button>}</section>

    <List list={lists[4]} career={career} busy={busy} editing={editing} setEditing={setEditing} save={save} />

    {([["Career profile", "career", careerFields], ["Personal details", "personal", personalFields]] as const).map(([title, key, fields]) =>
      <section className="panel" id={title} key={key}>{head(title, key)}
        {editing === key ? <ItemForm optional fields={fields} value={career[key]} busy={busy} cancel={() => setEditing("")} save={v => save({ [key]: v })} />
          : <dl>{fields.map(([f, label]) => <div key={f}><dt>{label}</dt><dd>{career[key][f] || "Not added"}</dd></div>)}</dl>}</section>)}

    <List list={lists[5]} career={career} busy={busy} editing={editing} setEditing={setEditing} save={save} />
  </>;
}

function List({ list, career, busy, editing, setEditing, save }: { list: (typeof lists)[number]; career: Career; busy: boolean; editing: string; setEditing: (v: string) => void; save: (p: Partial<Career>) => void }) {
  const items = career[list.key];
  const adding = `add:${list.key}`;
  return <section className="panel" id={list.title}>
    <div className="panel-head"><h3>{list.title}</h3><button className="link" onClick={() => setEditing(adding)}><Plus size={14} /> Add</button></div>
    {!items.length && editing !== adding && <p className="muted">Nothing added yet.</p>}
    {items.map((item, i) => editing === `${list.key}:${i}`
      ? <ItemForm key={i} fields={list.fields} value={item} busy={busy} cancel={() => setEditing("")} save={v => save({ [list.key]: items.map((x, j) => j === i ? v : x) })} />
      : <div className="experience entry" key={i}><div>
          <b>{[item[list.fields[0][0]], item[list.fields[1]?.[0]]].filter(Boolean).join(" · ")}</b>
          <small>{list.fields.slice(2).filter(f => f[2] !== "area" && item[f[0]]).map(f => `${f[1].replace(/ \(.*\)|\?/g, "")}: ${item[f[0]]}`).join(" · ")}</small>
          {item.description && <p className="muted pre">{item.description}</p>}</div>
          <button className="icon" aria-label={`Edit ${list.title} ${i + 1}`} onClick={() => setEditing(`${list.key}:${i}`)}><Pencil size={15} /></button>
          <button className="icon" aria-label={`Delete ${list.title} ${i + 1}`} disabled={busy} onClick={() => { if (confirm("Delete this entry?")) save({ [list.key]: items.filter((_, j) => j !== i) }); }}><Trash2 size={15} /></button></div>)}
    {editing === adding && <ItemForm fields={list.fields} value={{}} busy={busy} cancel={() => setEditing("")} save={v => save({ [list.key]: [...items, v] })} />}
  </section>;
}

function ItemForm({ fields, value, busy, save, cancel, optional }: { optional?: boolean; fields: readonly Field[]; value: Record<string, string>; busy: boolean; save: (v: Record<string, string>) => void; cancel: () => void }) {
  const [form, setForm] = useState<Record<string, string>>(() => ({ ...Object.fromEntries(optional ? [] : fields.filter(f => Array.isArray(f[2])).map(f => [f[0], (f[2] as string[])[0]])), ...value }));
  return <form className="form fields" onSubmit={e => { e.preventDefault(); save(form); }}>
    {fields.map(([key, label, type], i) => {
      const props = { value: form[key] || "", required: !optional && i === 0 && !Array.isArray(type), onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setForm({ ...form, [key]: e.target.value }) };
      return <label key={key} className={type === "area" ? "wide" : ""}>{label}
        {Array.isArray(type) ? <select {...props}>{optional && <option value="">Select</option>}{type.map(o => <option key={o}>{o}</option>)}</select>
          : type === "area" ? <textarea rows={4} {...props} /> : <input type={type || "text"} min={type === "number" ? 0 : undefined} step={key === "experience" ? "0.5" : undefined} {...props} />}</label>;
    })}
    <div className="actions wide"><button className="primary" disabled={busy}>Save</button><button type="button" className="secondary" onClick={cancel}>Cancel</button></div>
  </form>;
}

function TextForm({ value, hint, busy, save, cancel }: { value: string; hint?: string; busy: boolean; save: (v: string) => void; cancel: () => void }) {
  const [text, setText] = useState(value);
  return <form className="form" onSubmit={e => { e.preventDefault(); save(text.trim()); }}>
    <label>{hint}<textarea rows={4} maxLength={3000} aria-label={hint || "Text"} value={text} onChange={e => setText(e.target.value)} /></label>
    <div className="actions"><button className="primary" disabled={busy}>Save</button><button type="button" className="secondary" onClick={cancel}>Cancel</button></div>
  </form>;
}

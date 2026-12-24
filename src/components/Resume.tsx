import { download, type Ctx } from "./shared";
import { UploadButton } from "./ui";
import { AtsScore, CvCompanies } from "./Ats";

export function Resume({ ctx }: { ctx: Ctx }) {
  const { profile } = ctx;
  if (!profile) return <div className="empty"><h3>No CV yet</h3><p>PDF, DOCX or TXT, up to 5 MB.</p><UploadButton ctx={ctx} label="Upload CV" /></div>;
  return <>
    <AtsScore ctx={ctx} profile={profile} />
    <CvCompanies ctx={ctx} profile={profile} />
  <section className="panel">
    <div className="panel-head"><div><h3>{profile.fileName}</h3><p className="muted">Updated {new Date(profile.updatedAt).toLocaleString()}</p></div>
      <div className="actions"><button className="secondary" onClick={() => download(profile.fileName.replace(/\.\w+$/, "") + " text.txt", profile.resumeText)}>Download text</button><UploadButton ctx={ctx} label="Replace CV" /></div></div>
    <p className="muted">This is the text read from your file. The AI features use it, so check that nothing important is missing.</p>
    <pre className="resume-text">{profile.resumeText}</pre>
  </section></>;
}


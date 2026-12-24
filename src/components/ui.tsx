"use client";

import { Upload, Sparkles } from "lucide-react";
import { api, type Ctx } from "./shared";

export function Brand() {
  return <div className="brand"><div className="brand-icon"><Sparkles size={20} /></div><span>HireAgent <b>AI</b></span></div>;
}

export function Empty({ title, text, action, onAction }: { title: string; text: string; action?: string; onAction?: () => void }) {
  return <div className="empty"><h3>{title}</h3><p>{text}</p>{action && <button className="primary" onClick={onAction}>{action}</button>}</div>;
}

export function UploadButton({ ctx, label, className = "primary" }: { ctx: Ctx; label: string; className?: string }) {
  return <label className={`${className} file-button`} aria-disabled={ctx.busy}><Upload size={16} />{label}
    <input type="file" accept=".pdf,.docx,.txt" disabled={ctx.busy} onChange={e => {
      const input = e.target, file = input.files?.[0];
      if (!file) return;
      const form = new FormData(); form.append("file", file);
      ctx.run("Reading your CV…", async () => {
        const result = await api<{ warning?: string }>("/api/profile", "POST", form);
        ctx.go("Resume");
        return result.warning || "CV uploaded and analyzed.";
      }).finally(() => { input.value = ""; });
    }} />
  </label>;
}

"use client";

import { useState } from "react";
import { LoaderCircle, CheckCircle2 } from "lucide-react";
import { api } from "./shared";
import { Brand } from "./ui";

export default function AuthScreen({ onSignedIn }: { onSignedIn: () => Promise<void> }) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const register = mode === "register";

  function change(next: "login" | "register") { setMode(next); setError(""); setSuccess(""); setForm(f => ({ ...f, password: "" })); }

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setError(""); setSuccess("");
    try {
      if (register) {
        const { email } = await api<{ email: string }>("/api/auth/register", "POST", form);
        setForm({ name: "", email, password: "" }); setMode("login");
        setSuccess("Account created. Sign in with your email and password.");
      } else {
        await api("/api/auth/login", "POST", { email: form.email, password: form.password });
        await onSignedIn();
      }
    } catch (err) { setError((err as Error).message); }
    finally { setBusy(false); }
  }

  return <main className="auth-shell">
    <section className="auth-card">
      <Brand />
      <h1>{register ? "Create your account" : "Sign in"}</h1>
      <p className="muted">{register ? "Then sign in to open your dashboard." : "Welcome back. Enter your email and password."}</p>
      {success && <p className="alert success" role="status"><CheckCircle2 size={16} />{success}</p>}
      {error && <p className="alert error" role="alert">{error}</p>}
      <form onSubmit={submit} className="form">
        {register && <label>Full name<input required minLength={2} autoComplete="name" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></label>}
        <label>Email address<input required type="email" autoComplete="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} /></label>
        <label>Password<input required type="password" minLength={register ? 8 : undefined} autoComplete={register ? "new-password" : "current-password"} value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} placeholder={register ? "At least 8 characters" : ""} /></label>
        <button className="primary" disabled={busy}>{busy && <LoaderCircle size={16} className="spin" />}{register ? "Create account" : "Sign in"}</button>
      </form>
      <p className="switch">{register ? "Already have an account?" : "New to HireAgent AI?"} <button className="link" onClick={() => change(register ? "login" : "register")}>{register ? "Sign in" : "Create account"}</button></p>
    </section>
    <div className="auth-aside">
      <h2>Your job search, organised in one place.</h2>
      <ul><li>Read your CV and list your skills</li><li>Compare it with any job description</li><li>Draft cover letters and tailored CVs</li><li>Track applications and prepare for interviews</li></ul>
    </div>
  </main>;
}

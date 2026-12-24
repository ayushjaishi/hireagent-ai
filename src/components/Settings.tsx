"use client";

import { useState } from "react";
import { api, type Ctx } from "./shared";

export default function Settings({ ctx }: { ctx: Ctx }) {
  const [name, setName] = useState(ctx.user.name);
  const [pw, setPw] = useState({ currentPassword: "", newPassword: "" });
  return <div className="grid-2">
    <section className="panel"><h3>Account</h3>
      <form className="form" onSubmit={e => { e.preventDefault(); ctx.run("Saving…", async () => { await api("/api/account", "PATCH", { name }); return "Name updated."; }); }}>
        <label>Full name<input required minLength={2} value={name} onChange={e => setName(e.target.value)} /></label>
        <label>Email address<input value={ctx.user.email} disabled /></label>
        <button className="primary" disabled={ctx.busy}>Save name</button>
      </form></section>
    <section className="panel"><h3>Password</h3>
      <form className="form" onSubmit={e => { e.preventDefault(); ctx.run("Updating password…", async () => { await api("/api/account", "PATCH", pw); setPw({ currentPassword: "", newPassword: "" }); return "Password changed."; }); }}>
        <label>Current password<input required type="password" autoComplete="current-password" value={pw.currentPassword} onChange={e => setPw({ ...pw, currentPassword: e.target.value })} /></label>
        <label>New password<input required minLength={8} type="password" autoComplete="new-password" value={pw.newPassword} onChange={e => setPw({ ...pw, newPassword: e.target.value })} /></label>
        <button className="primary" disabled={ctx.busy}>Change password</button>
      </form></section>
  </div>;
}

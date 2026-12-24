"use client";

import { useCallback, useEffect, useState } from "react";
import { FileText, LayoutDashboard, LogOut, UserRound, Search, Target, PenLine, KanbanSquare, MessagesSquare, Settings as Cog, Briefcase, LoaderCircle, Menu, X } from "lucide-react";
import { api, type Application, type Ctx, type Job, type Profile, type User } from "@/components/shared";
import { Brand } from "@/components/ui";
import AuthScreen from "@/components/AuthScreen";
import Overview from "@/components/Overview";
import { Resume } from "@/components/Resume";
import CareerProfile from "@/components/CareerProfile";
import JobSearch, { initialSearch, type SearchState } from "@/components/Search";
import { emptyCareer, type Career } from "@/lib/career";
import Jobs from "@/components/Jobs";
import { Matching, Documents, Interview } from "@/components/AiPages";
import Tracker from "@/components/Tracker";
import Settings from "@/components/Settings";

const pages = [
  { id: "Overview", title: "Overview", icon: LayoutDashboard, View: Overview },
  { id: "Profile", title: "My profile", icon: UserRound, View: CareerProfile },
  { id: "Resume", title: "Resume", icon: FileText, View: Resume },
  { id: "Search", title: "Search jobs", icon: Search, View: JobSearch },
  { id: "Jobs", title: "Saved jobs", icon: Briefcase, View: Jobs },
  { id: "Matching", title: "AI matching", icon: Target, View: Matching },
  { id: "Documents", title: "CV and cover letters", icon: PenLine, View: Documents },
  { id: "Tracker", title: "Application tracker", icon: KanbanSquare, View: Tracker },
  { id: "Interview", title: "Interview prep", icon: MessagesSquare, View: Interview },
  { id: "Settings", title: "Settings", icon: Cog, View: Settings }
];

export default function Home() {
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [apps, setApps] = useState<Application[]>([]);
  const [career, setCareer] = useState<Career>(emptyCareer);
  const [search, setSearch] = useState<SearchState | null>(null);
  const [page, setPage] = useState("Overview");
  const [menu, setMenu] = useState(false);
  const [working, setWorking] = useState("");
  const [notice, setNotice] = useState<{ text: string; error?: boolean } | null>(null);

  const refresh = useCallback(async () => {
    const me = await api<{ user: User }>("/api/auth/me");
    const [p, j, a, c] = await Promise.all([api("/api/profile"), api("/api/jobs"), api("/api/applications"), api("/api/career")]);
    setProfile(p.profile); setJobs(j.jobs); setApps(a.applications); setCareer(c.career); setUser(me.user);
  }, []);

  useEffect(() => { refresh().catch(() => setUser(null)).finally(() => setLoading(false)); }, [refresh]);

  const go = (next: string) => { setPage(next); setMenu(false); setNotice(null); window.scrollTo(0, 0); };

  const run: Ctx["run"] = async (label, action) => {
    setWorking(label); setNotice(null);
    try {
      const message = await action();
      await refresh();
      if (message) setNotice({ text: message });
    } catch (e) {
      setNotice({ text: (e as Error).message, error: true });
    } finally { setWorking(""); }
  };

  async function logout() {
    await api("/api/auth/logout", "POST");
    setUser(null); setProfile(null); setJobs([]); setApps([]); setCareer(emptyCareer); setSearch(null); setPage("Overview"); setNotice(null);
  }

  if (loading) return <div className="loading"><LoaderCircle className="spin" /></div>;
  if (!user) return <AuthScreen onSignedIn={async () => { await refresh(); setPage("Overview"); }} />;

  const ctx: Ctx = { user, profile, jobs, apps, busy: !!working, run, go, career, search: search || initialSearch({ career }), setSearch };
  const current = pages.find(p => p.id === page)!;

  return <div className="app-shell">
    <aside className={`sidebar ${menu ? "open" : ""}`}>
      <div className="side-head"><Brand /><button className="icon menu-button" aria-label="Menu" aria-expanded={menu} onClick={() => setMenu(!menu)}>{menu ? <X size={20} /> : <Menu size={20} />}</button></div>
      <nav>{pages.map(p => <button key={p.id} className={`nav-item ${page === p.id ? "active" : ""}`} onClick={() => go(p.id)}><p.icon size={17} />{p.title}</button>)}</nav>
      <div className="sidebar-bottom">
        <div className="user-mini"><div className="avatar">{user.name.slice(0, 1).toUpperCase()}</div><div><b>{user.name}</b><small>{user.email}</small></div></div>
        <button className="nav-item" onClick={logout}><LogOut size={17} />Sign out</button>
      </div>
    </aside>
    <main className="main">
      <header className="topbar"><h1>{current.title}</h1></header>
      <div className="notices" aria-live="polite">
        {working && <p className="alert working"><LoaderCircle size={16} className="spin" />{working}</p>}
        {notice && <p className={`alert ${notice.error ? "error" : "success"}`}><span>{notice.text}</span><button className="icon" aria-label="Dismiss" onClick={() => setNotice(null)}><X size={15} /></button></p>}
      </div>
      <current.View key={page} ctx={ctx} />
    </main>
  </div>;
}

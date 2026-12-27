import { site, type Message } from '@room/shared';
import type { Session } from '@supabase/supabase-js';
import { useEffect, useState, type FormEvent } from 'react';
import { NavLink, Route, Routes } from 'react-router';
import { iconUrl } from '../os/render/icons.ts';
import { supabase, useRows } from './client.ts';
import { ArcadePage, FmPage, MessagesPage, Overview, SettingsPage, VenturesPage } from './pages.tsx';
import { ProjectEdit, ProjectsPage } from './projects.tsx';
import { RoomPage } from './room.tsx';
import { Button, Problem, Text } from './ui.tsx';

type Stage = 'load' | 'password' | 'code' | 'enrol' | 'in';
const Box = ({ children }: { children: React.ReactNode }) => <div className="grid min-h-screen place-items-center bg-slate-100 p-4 text-slate-900"><div className="w-full max-w-sm rounded-xl bg-white p-7 shadow"><h1 className="mb-5 flex items-center gap-3 text-xl font-semibold"><img src={iconUrl('pc')} alt="" className="size-8" />Emdad's Room admin</h1>{children}</div></div>;

export default function Admin() {
  const [stage, setStage] = useState<Stage>('load'), [session, setSession] = useState<Session | null>(null), [err, setErr] = useState<Error | null>(null), [busy, setBusy] = useState(false);
  const [email, setEmail] = useState(''), [password, setPassword] = useState(''), [code, setCode] = useState(''), [factor, setFactor] = useState(''), [qr, setQr] = useState<{ svg: string; secret: string } | null>(null);
  async function next(s: Session | null) {
    setSession(s); if (!s) { setStage('password'); return; }
    const { data, error } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel(); if (error) { setErr(error); setStage('password'); return; }
    if (data.currentLevel === 'aal2') { setStage('in'); return; }
    const f = await supabase.auth.mfa.listFactors(); if (f.error) { setErr(f.error); setStage('password'); return; }
    const ok = f.data.totp.find((x) => x.status === 'verified'); if (ok) { setFactor(ok.id); setStage('code'); } else setStage('enrol');
  }
  useEffect(() => { document.title = 'Admin'; void supabase.auth.getSession().then(({ data }) => next(data.session)); const { data } = supabase.auth.onAuthStateChange((e) => { if (e === 'SIGNED_OUT') { setSession(null); setStage('password'); } }); return () => data.subscription.unsubscribe(); }, []);
  const submit = (f: () => Promise<void>) => async (e: FormEvent) => { e.preventDefault(); if (busy) return; setBusy(true); setErr(null); try { await f(); } catch (x) { setErr(x as Error); } finally { setBusy(false); } };
  const signIn = submit(async () => { const { data, error } = await supabase.auth.signInWithPassword({ email, password }); if (error) throw new Error(error.code === 'invalid_credentials' ? 'That email and password do not match.' : error.message); setPassword(''); await next(data.session); });
  const verify = submit(async () => { const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId: factor, code: code.trim() }); if (error) { setCode(''); throw new Error('That code did not work. Use the newest one from your app.'); } setCode(''); setQr(null); await next((await supabase.auth.getSession()).data.session); });
  const enrol = async () => { setBusy(true); setErr(null); const old = await supabase.auth.mfa.listFactors(); for (const f of old.data?.all ?? []) if (f.status === 'unverified') await supabase.auth.mfa.unenroll({ factorId: f.id }); const { data, error } = await supabase.auth.mfa.enroll({ factorType: 'totp', friendlyName: `${site.os.name} ${new Date().toISOString().slice(0, 16)}` }); setBusy(false); if (error) { setErr(error); return; } setFactor(data.id); setQr({ svg: data.totp.qr_code, secret: data.totp.secret }); };
  const codeForm = <form className="grid gap-4" onSubmit={verify}><Text label="6-digit code" value={code} set={setCode} inputMode="numeric" autoComplete="one-time-code" maxLength={6} required autoFocus /><Problem error={err} /><Button kind="main" type="submit" disabled={busy}>Continue</Button></form>;
  if (stage === 'load') return <Box><p>Loading...</p></Box>;
  if (stage === 'password') return <Box><form className="grid gap-4" onSubmit={signIn}><Text label="Email" type="email" autoComplete="username" value={email} set={setEmail} required /><Text label="Password" type="password" autoComplete="current-password" value={password} set={setPassword} required /><Problem error={err} /><Button kind="main" type="submit" disabled={busy}>Sign in</Button></form></Box>;
  if (stage === 'code') return <Box><p className="mb-4 text-slate-700">Open your authenticator app and enter the code.</p>{codeForm}<Button className="mt-3 w-full" onClick={() => void supabase.auth.signOut()}>Use another account</Button></Box>;
  if (stage === 'enrol') return <Box>{qr ? <><p className="mb-3">Scan this with an authenticator app, then enter the code it shows.</p><img src={qr.svg} alt="QR code for your authenticator app" className="mx-auto mb-3 size-48" /><p className="mb-4 text-sm break-all text-slate-600">Cannot scan? Type this key: <code>{qr.secret}</code></p>{codeForm}</> : <><p className="mb-4">One more step. This dashboard needs a code from an authenticator app each time you sign in.</p><Problem error={err} /><Button kind="main" className="w-full" disabled={busy} onClick={() => void enrol()}>Set up the app</Button></>}</Box>;
  return <Dashboard email={session?.user.email ?? ''} />;
}

function Dashboard({ email }: { email: string }) {
  const msgs = useRows<Message>('messages'), fresh = msgs.data?.filter((m) => m.status === 'new').length ?? 0;
  const links = [['', 'Overview'], ['projects', 'Projects'], ['ventures', 'Ventures'], ['arcade', 'Arcade'], ['fm', site.radio.name], ['room', 'Room'], ['messages', fresh ? `Messages (${fresh})` : 'Messages'], ['settings', 'Settings']] as const;
  return <div className="min-h-screen bg-slate-50 text-slate-900 md:grid md:grid-cols-[13rem_1fr]">
    <aside className="border-b border-slate-200 bg-white p-3 md:border-r md:border-b-0"><p className="mb-3 hidden items-center gap-2 px-3 py-2 font-[Pixelify_Sans] text-lg md:flex"><img src={iconUrl('pc')} alt="" className="size-7" />{site.os.name}</p>
      <nav aria-label="Admin" className="flex gap-1 overflow-x-auto md:grid">{links.map(([p, l]) => <NavLink key={p} to={`/admin/${p}`} end={!p} className={({ isActive }) => `rounded-md px-3 py-2.5 whitespace-nowrap ${isActive ? 'bg-teal-100 font-medium text-teal-950' : 'hover:bg-slate-100'}`}>{l}</NavLink>)}</nav>
      <div className="mt-2 flex gap-2 md:mt-8 md:grid"><a href="/" target="_blank" className="rounded-md px-3 py-2.5 hover:bg-slate-100">View site</a><button className="rounded-md px-3 py-2.5 text-left hover:bg-slate-100" onClick={() => void supabase.auth.signOut()}>Sign out</button></div><p className="mt-2 hidden truncate px-3 text-sm text-slate-600 md:block" title={email}>{email}</p></aside>
    <main className="max-w-5xl p-5 md:p-8"><Problem error={msgs.error} /><Routes><Route path="/admin" element={<Overview />} /><Route path="/admin/projects" element={<ProjectsPage />} /><Route path="/admin/projects/:id" element={<ProjectEdit />} /><Route path="/admin/ventures" element={<VenturesPage />} /><Route path="/admin/arcade" element={<ArcadePage />} /><Route path="/admin/fm" element={<FmPage />} /><Route path="/admin/room" element={<RoomPage />} /><Route path="/admin/messages" element={<MessagesPage />} /><Route path="/admin/settings" element={<SettingsPage />} /><Route path="*" element={<p>This page does not exist.</p>} /></Routes></main></div>;
}

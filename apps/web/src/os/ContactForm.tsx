import { contactSchema, site, topics, type Settings } from '@room/shared';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { RequestError, sendContact, whatsappUrl } from '../lib/api.ts';

const KEY = 'room:contact-draft';
type Draft = { name: string; reply_to: string; topic: string; message: string; website: string };
const empty: Draft = { name: '', reply_to: '', topic: topics[0], message: '', website: '' };
const load = (): Draft => { try { return { ...empty, ...JSON.parse(sessionStorage.getItem(KEY) ?? '{}') }; } catch { return empty; } };

/** Real form fields. Used over the CRT and in the simple view. */
export function ContactForm({ settings, look, onResult }: { settings: Settings; look: 'crt' | 'plain'; onResult?: (r: 'sent' | 'error') => void }) {
  const [v, setV] = useState<Draft>(empty), [err, setErr] = useState<{ field: string; text: string } | null>(null), [phase, setPhase] = useState<'edit' | 'busy' | 'sent' | 'failed'>('edit');
  const form = useRef<HTMLFormElement>(null), done = useRef<HTMLHeadingElement>(null);
  useEffect(() => { setV(load()); }, []);
  useEffect(() => { if (phase === 'sent') done.current?.focus(); }, [phase]);
  const change = (k: keyof Draft) => (e: { target: { value: string } }) => { const n = { ...v, [k]: e.target.value }; setV(n); if (err?.field === k) setErr(null); try { sessionStorage.setItem(KEY, JSON.stringify(n)); } catch { /* fine */ } };
  const fail = (field: string, text: string) => { setErr({ field, text }); setPhase('edit'); form.current?.querySelector<HTMLElement>(`[name="${field}"]`)?.focus(); };
  async function submit(e: FormEvent) {
    e.preventDefault(); if (phase === 'busy') return;
    const p = contactSchema.safeParse(v); if (!p.success) { const i = p.error.issues[0]!; fail(String(i.path[0]), i.message); return; }
    setPhase('busy'); setErr(null);
    try { await sendContact(p.data); setPhase('sent'); onResult?.('sent'); setV(empty); try { sessionStorage.removeItem(KEY); } catch { /* fine */ } }
    catch (x) { const r = x as RequestError; onResult?.('error'); if (r.field) fail(r.field, r.message); else { setErr({ field: '', text: r.message }); setPhase('failed'); } }
  }
  const direct = [
    ...(settings.whatsapp ? [{ label: 'WhatsApp', href: whatsappUrl(settings.whatsapp) }] : []),
    ...(settings.email ? [{ label: 'Email', href: `mailto:${settings.email}` }] : []), ...(look === 'crt' ? settings.socials.slice(0, 4) : settings.socials).map((s) => ({ label: s.label, href: s.url })),
  ];
  const links = direct.map((d, i) => <a key={d.href} className={`btn ${phase === 'failed' && i < 2 ? 'btn-hot' : ''}`} href={d.href} {...(d.href.startsWith('http') ? { target: '_blank', rel: 'noopener' } : {})}>{d.label}</a>);
  if (phase === 'sent') return (
    <div className={`contact ${look}`}><h3 ref={done} tabIndex={-1}>Message received</h3><p>Thank you. Expect a reply {site.replyTime}.</p><div className="row"><button className="btn" type="button" onClick={() => setPhase('edit')}>Write another</button>{links}</div></div>
  );
  const bad = (k: string) => (err?.field === k ? { 'aria-invalid': true, 'aria-describedby': 'c-err' } : {});
  return (
    <form ref={form} className={`contact ${look}`} onSubmit={submit} noValidate>
      <label>Name<input name="name" autoComplete="name" maxLength={100} value={v.name} onChange={change('name')} {...bad('name')} /></label>
      <label>Email or phone<input name="reply_to" autoComplete="email" maxLength={200} value={v.reply_to} onChange={change('reply_to')} {...bad('reply_to')} /></label>
      <label className="wide">What is it about?<select name="topic" value={v.topic} onChange={change('topic')}>{topics.map((t) => <option key={t}>{t}</option>)}</select></label>
      <label className="wide grow">Message<textarea name="message" rows={3} maxLength={4000} value={v.message} onChange={change('message')} {...bad('message')} /></label>
      <label className="trap" aria-hidden="true">Website<input name="website" tabIndex={-1} autoComplete="off" value={v.website} onChange={change('website')} /></label>
      <p id="c-err" className="wide err" role="alert">{err ? `${err.text}${phase === 'failed' && direct.length ? ' Your text is safe. You can also use the buttons below.' : phase === 'failed' ? ' Your text is safe here.' : ''}` : ''}</p>
      <div className="wide row"><button className="btn btn-main" disabled={phase === 'busy'}>{phase === 'busy' ? 'Sending...' : phase === 'failed' ? 'Try again' : 'Send message'}</button>{links}</div>
    </form>
  );
}

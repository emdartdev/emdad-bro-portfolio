import { QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query';
import { Component, lazy, StrictMode, Suspense, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import { bakedContent, getContent, getProject } from './lib/api.ts';
import { hasWebGL } from './lib/quality.ts';
import { save } from './lib/store.ts';
import { Lite } from './lite/Lite.tsx';
import { parseRoute } from './os/core/route.ts';
import './styles.css';

const RoomApp = lazy(() => import('./RoomApp.tsx')), Admin = lazy(() => import('./admin/Admin.tsx'));
const q = new URLSearchParams(location.search), view = q.get('view'), admin = /^\/admin(\/|$)/.test(location.pathname);
if (view === 'room') { save('room:lite', null); history.replaceState(null, '', location.pathname); }
let stored = false; try { stored = localStorage.getItem('room:lite') === '1'; } catch { /* storage blocked */ }
const lite = !admin && (view === 'lite' || (stored && view !== 'flat') || !hasWebGL());
document.documentElement.className = admin ? 'admin' : lite ? '' : 'room';

function LivePage() {
  const path = location.pathname, r = parseRoute(path), { a, b } = r?.os ?? {}, content = useQuery({ queryKey: ['content'], queryFn: getContent, initialData: bakedContent, initialDataUpdatedAt: 0 }).data ?? bakedContent(), on = r?.os.program === 'projects' && !!a && !!b;
  const d = useQuery({ queryKey: ['project', a, b], queryFn: () => getProject(a!, b!), enabled: on, retry: 1 });
  return <Lite path={path} content={content} detail={d.data ?? null} detailError={d.isError} q={stored && view !== 'lite' ? '' : '?view=lite'} />;
}
/** If the room breaks, the visitor still gets every page. */
class Guard extends Component<{ children: ReactNode }, { bad: boolean }> {
  override state = { bad: false };
  static getDerivedStateFromError() { return { bad: true }; }
  override componentDidCatch(e: unknown) { console.error(e); if (!admin) document.documentElement.className = ''; }
  override render() { return this.state.bad ? (admin ? <p style={{ padding: 24 }}>Something broke. Refresh the page. If it keeps happening, sign out and in again.</p> : <LivePage />) : this.props.children; }
}
const client = new QueryClient({ defaultOptions: { queries: { retry: 2, refetchOnWindowFocus: false } } });
createRoot(document.getElementById('root')!).render(
  <StrictMode><QueryClientProvider client={client}><Guard><BrowserRouter><Suspense fallback={null}>{admin ? <Admin /> : lite ? <LivePage /> : <RoomApp />}</Suspense></BrowserRouter></Guard></QueryClientProvider></StrictMode>,
);

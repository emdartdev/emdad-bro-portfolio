import type { Settings } from '@room/shared';
import { site } from '@room/shared';
import { Link } from 'react-router';
import { imageUrl } from '../lib/api.ts';
import { ownPortrait } from '../lib/portrait.ts';
import { useRoom } from '../lib/store.ts';
import { goFull, toggleMute } from '../os/useOs.ts';
import { iconUrl, type IconName } from '../os/render/icons.ts';

const dock: [string, string, IconName, string][] = [['About me', 'About', 'about', '/about'], ['Projects', 'Projects', 'projects', '/projects'], ['Arcade', 'Arcade', 'arcade', '/arcade'], [site.radio.name, 'FM', 'fm', '/fm'], ['Contact', 'Contact', 'contact', '/contact']];
const Icon = ({ n, ink }: { n: IconName; ink?: string }) => <img src={iconUrl(n, undefined, ink)} alt="" draggable={false} />;

export function Hud({ level, settings }: { level: 'room' | 'desk' | 'screen'; settings: Settings }) {
  const muted = useRoom((s) => s.muted), hover = useRoom((s) => s.hover), started = useRoom((s) => s.started), cream = '#fff6e4';
  return (
    <>
      <div className="hud" data-off={level === 'screen'} inert={level === 'screen'}>
        <Link className="who" to="/about">
          <img src={imageUrl(settings.portrait_path, 480) ?? ownPortrait.small} alt="" draggable={false} />
          <span className="id"><strong>{settings.owner_name}</strong><small className="long">{settings.owner_role.split(' & ').map((r, i) => <span key={r}>{i > 0 && <><i aria-hidden="true" /><span className="sr"> & </span></>}{r}</span>)}</small><small className="short">{site.owner.roleShort}</small></span>
          <svg className="go" viewBox="0 0 16 16" aria-hidden="true"><path d="M6 3.5 10.5 8 6 12.5" /></svg>
        </Link>
        <div className="tools">
          <button type="button" onClick={toggleMute} aria-label={muted ? 'Turn sound on' : 'Turn sound off'}><Icon n={muted ? 'soundOff' : 'soundOn'} ink={cream} /></button>
          <button type="button" className="fs" onClick={goFull} aria-label="Fullscreen"><Icon n="full" ink={cream} /></button>
          <Link to="/help" aria-label="Help"><Icon n="help" ink={cream} /></Link>
        </div>
        {!muted && !started && <div className="ask" role="group" aria-label="Sound"><span>Soft music and sounds?</span><button type="button" className="yes" onClick={() => {}}>Sound on</button><button type="button" onClick={toggleMute}>Sound off</button></div>}
        <p className="place">{settings.place}<br />{settings.room_date}</p>
        <nav className="dock" aria-label="Programs">{dock.map(([l, s, i, to]) => <Link key={to} to={to}><Icon n={i} /><span className="long">{l}</span><span className="short">{s}</span></Link>)}</nav>
        <Link className="toggle" to={level === 'desk' ? '/' : '/desk'}>{level === 'desk' ? 'Room view' : 'Desk view'}</Link>
      </div>
      {hover && <div className="tip" style={{ left: `clamp(90px, ${hover.x}px, calc(100% - 90px))`, top: Math.max(56, hover.y) }}>{hover.label}</div>}
    </>
  );
}

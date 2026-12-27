import type { OsAction, OsNode } from '../core/types.ts';

type Props = { nodes: OsNode[]; act: (a: OsAction, id: string) => void; focus: (id: string) => void; title: string };

/** The same screen as real elements: visually hidden, but reachable by keyboard and screen readers. */
export function Mirror({ nodes, act, focus, title }: Props) {
  const one = (n: OsNode) => {
    switch (n.kind) {
      case 'text': { const s = n.lines.join(' ').trim(); const T = (n.level ? `h${n.level}` : 'p') as 'h1'; return s ? <T key={n.id}>{s}</T> : null; }
      case 'image': return n.alt && n.src ? <p key={n.id} role="img" aria-label={n.alt} /> : null;
      case 'progress': return <div key={n.id} role="progressbar" aria-label="Song progress" aria-valuenow={Math.round(n.value * 100)} aria-valuetext={n.label} />;
      case 'button': {
        const name = n.aria ?? [n.label, n.sub].filter(Boolean).join(', ');
        const common = { id: `os-${n.id}`, onFocus: () => focus(n.id), 'aria-current': n.on ? ('true' as const) : undefined };
        return n.action.type === 'link'
          ? <a key={n.id} {...common} href={n.action.url} target="_blank" rel="noopener">{name} (new tab)</a>
          : <button key={n.id} {...common} type="button" disabled={n.disabled} onClick={() => act(n.action, n.id)}>{name}</button>;
      }
      case 'scroll': return <section key={n.id} aria-label={n.label}>{n.children.map(one)}</section>;
      default: return null;
    }
  };
  return <main className="mirror" aria-label={title}>{nodes.map(one)}</main>;
}

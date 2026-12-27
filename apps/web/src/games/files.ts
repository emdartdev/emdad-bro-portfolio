/** What each game asks for before its menu: shapes, people, and people of EMD Theft Auto VI. While a visitor reads the guide these come in quietly, so that Start has less to wait for. `scripts/check-bundle.ts` weighs the shapes. */
export const first: Record<string, readonly [shapes: string, people: string, emd?: string]> = {
  'emd-theft-auto': ['cars guns', '', 'joy man tara woman'],
  'highway-hungama': ['bikes cars farm', 'amma badhon lalu-lo lalu lungi rocky-lo sari sergeant-lo shimu-lo student tourist zero-lo'],
  'potka-panic': ['toys', 'amma dadu khoka mithu moyna nani ostad potka tuni'],
  'goli-runner': ['alley farm toys', 'buyer chacha farmer girl lungi mithu nani potka sari student tuni'],
  blockwright: ['farm guns', 'ostad'],
  'cube-friends': ['cubeland cubes', ''],
  'checkpoint-city': ['cars', 'courier latif lungi moyna mukta postman sari shawkat student tourist', 'aunty man uncle woman'],
  'monsoon-nitro': ['cars racers', 'mita rashed', 'docker man uncle woman'],
  'rooftop-kings': ['', 'boatman buyer dhil miller painter rafi rider'],
  'rickshaw-raptors': ['beasts cars', 'bella boatman boro buyer dadu jobbar miller rider'],
  'steel-delta': ['cars guns robots', ''],
  'last-island': ['cars guns', 'boatman captain nightowl painter ranger sprinter'],
  'bamboo-fort': ['', 'archer bomber giant king kiter lathi sentry worker'],
  'golden-paddy': ['farm', 'boatman buyer farmer girl master miller nani rider'],
};
const words = (s = '') => s.split(' ').filter(Boolean);
export const filesOf = (slug: string): string[] => { const f = first[slug]; return f ? [...words(f[0]).map((n) => `/games/${n}.dat`), ...[...words(f[1]).map((n) => `/games/people/${n}`), ...words(f[2]).map((n) => `/games/emd-theft-auto/people/${n}`)].flatMap((u) => [`${u}.dat`, `${u}.webp`])] : []; };
/** Fills the browser's cache, a few files at a time and behind everything else. Not for visitors who asked to save data. */
export function fetchAhead(slug: string): () => void {
  let on = !(navigator as { connection?: { saveData?: boolean } }).connection?.saveData; const list = filesOf(slug), next = async (): Promise<void> => { const u = list.shift(); if (!on || !u) return; await fetch(u, { priority: 'low' }).then((r) => r.arrayBuffer()).catch(() => { on = false; }); return next(); };
  void next(); void next(); void next(); return () => { on = false; };
}

// Runs before first paint, right after the empty picture at the top of the page. When 3D is possible it hides the plain page behind a picture of the room,
// placed exactly where the 3D room will stand (the same sums as `stillStyle` in rig.ts, checked by boot.test.ts), and asks for the room's files at once.
(function () {
  var q = location.search, p = location.pathname, n = navigator, d = document, el = d.getElementById('still'), lite = /[?&]view=lite/.test(q);
  if (/^\/admin/.test(p)) return;
  try { lite = lite || (localStorage.getItem('room:lite') === '1' && !/[?&]view=(room|flat)/.test(q)); } catch (e) { /* storage blocked */ }
  if (lite || !window.WebGL2RenderingContext) return;
  d.documentElement.className = 'room';
  if (!el || /[?&]view=flat/.test(q)) return;
  var T = Math.tan, A = Math.atan, D = Math.PI / 180, w = innerWidth, h = innerHeight, a = w / h, up = Math.min(1, Math.max(0, (1.35 - a) / 0.75)), l = p === '/' ? 'room' : /^\/desk\/?$/.test(p) ? 'desk' : 'screen';
  var half = T((l === 'screen' ? 37 : 40) * D), shape = l === 'room' ? 1.75 : l === 'desk' ? 1.6 : 0.8, turn = 0, v;
  if (l === 'screen') v = Math.max(0.259 / 2 / 0.738 / (a > 1 ? 0.85 : 0.8), 0.345 / 2 / 0.738 / 0.95 / a);
  else {
    var wide = T((l === 'room' ? 19.8 : 19.5) * D), tall = T((l === 'room' ? 21 : 23) * D); v = Math.min(wide + (tall - wide) * up, T(A(half) - 3.5 * D) / a);
    if (l === 'room') turn = up * A(0.42 / 3.35) + (1 - up) * A(0.09 / 3.7);
  }
  var full = (h / v) * half, tallness = full / shape, s = el.style;
  s.width = full + 'px'; s.height = tallness + 'px'; s.left = w / 2 - full / 2 - (T(turn) * h) / 2 / v + 'px'; s.top = h / 2 - tallness / 2 + 'px';
  el.crossOrigin = 'anonymous'; el.fetchPriority = 'high'; el.src = '/room/' + l + '_on_low.webp';
  // The same rule as `detectQuality` in quality.ts: weak phones keep the small picture.
  var weak = /[?&]quality=low/.test(q) || (n.connection && n.connection.saveData) || (n.deviceMemory || 8) <= 3 || (matchMedia('(pointer: coarse)').matches && (n.hardwareConcurrency || 8) <= 4);
  function ask(rel, href, as) { var k = d.createElement('link'); k.rel = rel; k.href = href; if (as) { k.as = as; k.crossOrigin = 'anonymous'; } d.head.appendChild(k); }
  (el.getAttribute('data-code') || '').split(' ').forEach(function (f) { if (f) ask('modulepreload', f); });
  ask('preload', '/room/room.dat', 'fetch'); if (!weak) ask('preload', '/room/' + l + '_on_high.webp', 'fetch');
})();

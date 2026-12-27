export type Quality = 'high' | 'medium' | 'low';

/** Whether the browser knows 3D. If its graphics card then refuses, the room fails to open and `Guard` in main.tsx shows the plain page. Trying it here first would cost a third of a second. */
export const hasWebGL = () => typeof WebGL2RenderingContext !== 'undefined';
export function detectQuality(): Quality {
  if (typeof navigator === 'undefined') return 'medium';
  const forced = new URLSearchParams(location.search).get('quality'); if (forced === 'high' || forced === 'medium' || forced === 'low') return forced;
  const n = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  const phone = matchMedia('(pointer: coarse)').matches;
  if (n.connection?.saveData || (n.deviceMemory ?? 8) <= 3 || (phone && (n.hardwareConcurrency ?? 8) <= 4)) return 'low';
  return 'medium';
}
/** A closer guess from the graphics card's name, asked of the 3D picture that is already open: opening another one only for the name took a third of a second. */
export function rateGpu(g: WebGLRenderingContext | WebGL2RenderingContext): Quality | null {
  if (new URLSearchParams(location.search).get('quality') || detectQuality() === 'low' || matchMedia('(pointer: coarse)').matches) return null;
  try {
    const x = g.getExtension('WEBGL_debug_renderer_info'), gpu = x ? String(g.getParameter(x.UNMASKED_RENDERER_WEBGL)) : '';
    if (/SwiftShader|llvmpipe|Basic Render/i.test(gpu)) return 'low';
    if (/RTX|GTX|RX \d{3}|Apple M|Arc/i.test(gpu)) return 'high';
  } catch { /* the name is hidden */ }
  return null;
}
export const settings = { high: { dpr: 2, pics: 'high', depth: 2048, screen: 4 }, medium: { dpr: 1.5, pics: 'high', depth: 2048, screen: 3 }, low: { dpr: 1, pics: 'low', depth: 1024, screen: 3 } } as const;
export const lower = (q: Quality): Quality => (q === 'high' ? 'medium' : 'low');

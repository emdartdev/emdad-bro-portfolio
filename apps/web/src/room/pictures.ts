import { LinearFilter, LinearMipmapLinearFilter, Texture, TextureLoader } from 'three';

/** Loads a picture for the graphics card. It is unpacked away from the page's own thread, so a big one never makes the page stutter. */
export async function picture(url: string, priority: 'high' | 'low' | 'auto' = 'auto'): Promise<Texture> {
  try {
    const r = await fetch(url, { priority }); if (!r.ok) throw new Error(`${url}: ${r.status}`);
    const t = new Texture(await createImageBitmap(await r.blob(), { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }));
    t.flipY = false; t.needsUpdate = true; t.minFilter = LinearMipmapLinearFilter; t.magFilter = LinearFilter; t.addEventListener('dispose', () => (t.image as ImageBitmap).close()); return t;
  } catch { return new TextureLoader().loadAsync(url); } // an older browser, or a picture host that only answers ordinary pictures
}

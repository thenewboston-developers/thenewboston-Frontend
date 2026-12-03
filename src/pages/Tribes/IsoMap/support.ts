// What the browser can do for the map. Kept free of three.js so the page can decide before loading it.

let webgl: boolean | null = null;

// Asked once per page: every check costs the browser a drawing context, and it only keeps a few alive
export const webglAvailable = () => {
  if (webgl !== null) return webgl;
  if (typeof window === 'undefined' || typeof WebGLRenderingContext === 'undefined') {
    webgl = false;
    return webgl;
  }
  try {
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('webgl2') || canvas.getContext('webgl');
    webgl = !!context;
    context?.getExtension('WEBGL_lose_context')?.loseContext();
  } catch {
    webgl = false;
  }
  return webgl;
};

export const prefersReducedMotion = () =>
  typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

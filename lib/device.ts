export const LITE_STORAGE_KEY = 'sc_lite';
export const LITE_AUTO_KEY = 'sc_lite_auto';

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return true;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function detectWebGL(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
    if (!gl) return false;
    const lose = (gl as WebGLRenderingContext).getExtension('WEBGL_lose_context');
    lose?.loseContext();
    return true;
  } catch {
    return false;
  }
}

export function isTouchDevice(): boolean {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(pointer: coarse)').matches;
}

export function isCompactViewport(): boolean {
  if (typeof window === 'undefined') return false;
  return window.innerWidth < 768;
}

type NetworkInformationLike = {
  saveData?: boolean;
  effectiveType?: string;
};

export function connectionInfo(): { saveData: boolean; effectiveType: string } {
  if (typeof navigator === 'undefined') return { saveData: false, effectiveType: 'unknown' };
  const conn = (navigator as Navigator & { connection?: NetworkInformationLike }).connection;
  return { saveData: Boolean(conn?.saveData), effectiveType: conn?.effectiveType ?? 'unknown' };
}

/** Automatic Lite-mode recommendation for low-end devices or slow connections. */
export function shouldAutoLite(): boolean {
  if (typeof window === 'undefined') return true;
  if (prefersReducedMotion()) return true;
  if (!detectWebGL()) return true;
  const conn = connectionInfo();
  if (conn.saveData) return true;
  if (['slow-2g', '2g', '3g'].includes(conn.effectiveType)) return true;
  const nav = navigator as Navigator & { deviceMemory?: number; hardwareConcurrency?: number };
  if (typeof nav.deviceMemory === 'number' && nav.deviceMemory <= 2) return true;
  if (typeof nav.hardwareConcurrency === 'number' && nav.hardwareConcurrency > 0 && nav.hardwareConcurrency <= 4) return true;
  return false;
}

/** Connection that is likely to make 3D load painfully: used to skip downloads entirely. */
export function isVerySlowConnection(): boolean {
  if (typeof window === 'undefined') return true;
  const conn = connectionInfo();
  return conn.saveData || ['slow-2g', '2g'].includes(conn.effectiveType);
}

export function prefersImportant3D(): boolean {
  return isTouchDevice() && isCompactViewport();
}
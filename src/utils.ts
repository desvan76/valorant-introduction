/** Minimal DOM helper: query one element by selector. */
export function qs<T extends HTMLElement = HTMLElement>(selector: string, parent: ParentNode = document): T {
  const el = parent.querySelector(selector);
  if (!el) throw new Error(`Element not found: ${selector}`);
  return el as T;
}

/** Escape a string before inserting it into HTML. */
export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Convert Riot's custom rich-text tags to safe HTML spans.
 *
 * Known tags: <whitebold>…</>, <debuffred>…</>, <teal>…</>
 * Closing tag is always </> (no tag name).
 * Anything else is escaped normally.
 */
export function parseRiotText(raw: string): string {
  // First escape every real HTML special char so we can safely inject spans.
  const escaped = raw
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

  return escaped
    // <whitebold>text</>  → bold white keyword
    .replace(/&lt;whitebold&gt;([\s\S]*?)&lt;\/&gt;/g,
      '<span class="rt-whitebold">$1</span>')
    // <debuffred>text</>  → red debuff keyword
    .replace(/&lt;debuffred&gt;([\s\S]*?)&lt;\/&gt;/g,
      '<span class="rt-debuffred">$1</span>')
    // <teal>text</>       → teal keyword
    .replace(/&lt;teal&gt;([\s\S]*?)&lt;\/&gt;/g,
      '<span class="rt-teal">$1</span>')
    // strip any remaining unknown <tag> and </> so they don't show as text
    .replace(/&lt;\/?[\w\s="'#.]*&gt;/g, '');
}

import { initIcons } from './icons';

/** Re-render lucide icons after injecting new HTML. */
export function refreshIcons(): void {
  initIcons();
}

/** Inline SVG placeholder for broken images. */
export const FALLBACK_IMAGE =
  'data:image/svg+xml,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 100">
      <rect width="160" height="100" fill="#111f2d"/>
      <text x="80" y="52" fill="#8b9bb0" font-family="sans-serif" font-size="12" text-anchor="middle">No image</text>
    </svg>`
  );

/** Attach a fallback source to an image element. */
export function withFallback(img: HTMLImageElement): void {
  img.addEventListener('error', () => {
    img.src = FALLBACK_IMAGE;
  }, { once: true });
}

/** Simple in-memory + sessionStorage cache so API data survives navigation. */
const cache = new Map<string, unknown>();

export async function cached<T>(key: string, loader: () => Promise<T>): Promise<T> {
  if (cache.has(key)) return cache.get(key) as T;
  try {
    const stored = sessionStorage.getItem(key);
    if (stored) {
      const parsed = JSON.parse(stored) as T;
      cache.set(key, parsed);
      return parsed;
    }
  } catch {
    /* sessionStorage unavailable - just fetch */
  }
  const data = await loader();
  cache.set(key, data);
  try {
    sessionStorage.setItem(key, JSON.stringify(data));
  } catch {
    /* ignore quota errors */
  }
  return data;
}

/** Format a number as credits, e.g. 2900 -> "2,900". */
export function formatCredits(value: number): string {
  return value > 0 ? value.toLocaleString('en-US') : 'Free';
}

import type { Language } from '@/lib/i18n';

const cache = new Map<string, string>();

function cacheKey(text: string, to: Language): string {
  return `${to}:${text}`;
}

/** Traduce desde español al idioma del sitio. Si falla, devuelve el original. */
export async function translateFromSpanish(
  text: string,
  to: Language
): Promise<string> {
  const trimmed = text.trim();
  if (!trimmed || to === 'es') return trimmed;

  const key = cacheKey(trimmed, to);
  const hit = cache.get(key);
  if (hit) return hit;

  if (typeof window !== 'undefined') {
    try {
      const stored = sessionStorage.getItem(`tr:${key}`);
      if (stored) {
        cache.set(key, stored);
        return stored;
      }
    } catch {
      /* ignore */
    }
  }

  const chunks = splitForTranslate(trimmed);
  const parts: string[] = [];

  for (const chunk of chunks) {
    const translated = await translateChunk(chunk, to);
    parts.push(translated);
  }

  const result = parts.join('\n\n').trim() || trimmed;
  cache.set(key, result);

  if (typeof window !== 'undefined') {
    try {
      sessionStorage.setItem(`tr:${key}`, result);
    } catch {
      /* ignore quota */
    }
  }

  return result;
}

function splitForTranslate(text: string): string[] {
  const paragraphs = text.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  if (paragraphs.length === 0) return [text];

  const chunks: string[] = [];
  let current = '';

  for (const paragraph of paragraphs) {
    if ((current + '\n\n' + paragraph).length > 1400) {
      if (current) chunks.push(current);
      if (paragraph.length > 1400) {
        for (let i = 0; i < paragraph.length; i += 1400) {
          chunks.push(paragraph.slice(i, i + 1400));
        }
        current = '';
      } else {
        current = paragraph;
      }
    } else {
      current = current ? `${current}\n\n${paragraph}` : paragraph;
    }
  }

  if (current) chunks.push(current);
  return chunks;
}

async function translateChunk(text: string, to: Language): Promise<string> {
  try {
    const url =
      'https://translate.googleapis.com/translate_a/single?client=gtx&sl=es&tl=' +
      encodeURIComponent(to) +
      '&dt=t&q=' +
      encodeURIComponent(text);

    const response = await fetch(url);
    if (!response.ok) return text;

    const data = await response.json();
    if (!Array.isArray(data) || !Array.isArray(data[0])) return text;

    const joined = data[0]
      .map((row: unknown) => (Array.isArray(row) ? String(row[0] ?? '') : ''))
      .join('');

    return joined.trim() || text;
  } catch {
    return text;
  }
}

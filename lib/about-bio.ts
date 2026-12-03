export type AboutLanguage = 'es' | 'en' | 'pt';

export interface AboutCopy {
  mini: string;
  full: string;
}

const MINI_HEADING = /^(?:#\s*)?(?:mini|corta|short)\s*:?\s*$/i;
const FULL_HEADING = /^(?:#\s*)?(?:full|completa|larga|long)\s*:?\s*$/i;

const LANGUAGE_TOKENS: Record<AboutLanguage, string[]> = {
  es: ['es', 'espanol', 'spanish', 'castellano'],
  en: ['en', 'english', 'ingles'],
  pt: ['pt', 'portugues', 'portuguese'],
};

function tokensFromFileName(name: string): string[] {
  const base = name
    .replace(/\.[^.]+$/, '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

  return base.split(/[^a-z0-9]+/).filter(Boolean);
}

export function languageFromFileName(name: string): AboutLanguage | null {
  const tokens = new Set(tokensFromFileName(name));
  const matches = (Object.keys(LANGUAGE_TOKENS) as AboutLanguage[]).filter((lang) =>
    LANGUAGE_TOKENS[lang].some((token) => tokens.has(token))
  );

  return matches.length === 1 ? matches[0] : null;
}

export function parseAboutDocument(raw: string): AboutCopy | null {
  const text = raw
    .replace(/^\uFEFF/, '')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .trim();

  if (!text) return null;

  const lines = text.split('\n');
  const miniIdx = lines.findIndex((line) => MINI_HEADING.test(line.trim()));
  const fullIdx = lines.findIndex((line) => FULL_HEADING.test(line.trim()));

  if (miniIdx !== -1) {
    const miniEnd = fullIdx > miniIdx ? fullIdx : lines.length;
    const mini = cap(lines.slice(miniIdx + 1, miniEnd).join('\n').trim());
    const full = fullIdx !== -1 ? cap(lines.slice(fullIdx + 1).join('\n').trim()) : '';
    return mini ? { mini, full } : null;
  }

  const hasBlankLine = /\n\s*\n/.test(text);
  const paragraphs = (hasBlankLine ? text.split(/\n\s*\n/) : lines)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);

  if (paragraphs.length === 0) return null;

  return {
    mini: cap(paragraphs[0]),
    full: cap(paragraphs.slice(1).join('\n\n')),
  };
}

function cap(value: string): string {
  return value.length > 20000 ? value.slice(0, 20000) : value;
}

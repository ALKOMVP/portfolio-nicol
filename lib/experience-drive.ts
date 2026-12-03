import type { AboutLanguage } from '@/lib/about-bio';

export type ExperienceType =
  | 'festival'
  | 'theater'
  | 'cultural'
  | 'convention'
  | 'research'
  | 'residency';

export interface DriveEvent {
  id: string;
  title: string;
  date: string;
  location: string;
  description: string;
  type: ExperienceType | string;
}

const EXPERIENCE_WORDS = new Set([
  'experiencia',
  'experiencias',
  'experience',
  'experiences',
  'eventos',
  'evento',
  'events',
  'event',
]);

const LANGUAGE_TOKENS: Record<AboutLanguage, string[]> = {
  es: ['es', 'espanol', 'spanish', 'castellano'],
  en: ['en', 'english', 'ingles'],
  pt: ['pt', 'portugues', 'portuguese'],
};

const LABELS = {
  type: ['tipo de evento', 'tipo', 'type', 'categoria', 'category'],
  date: ['fecha', 'ano', 'year', 'date'],
  location: ['lugar', 'location', 'cidade', 'city', 'donde'],
  eventName: ['nombre del evento', 'nombre', 'name', 'titulo', 'title'],
  description: ['descripcion', 'texto', 'description'],
};

export function fold(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function tokensFromFileName(name: string): string[] {
  return fold(name.replace(/\.[^.]+$/, '')).split(/[^a-z0-9]+/).filter(Boolean);
}

export function isExperienceFileName(name: string): boolean {
  return tokensFromFileName(name).some((token) => EXPERIENCE_WORDS.has(token));
}

export function experienceLanguageFromFileName(name: string): AboutLanguage | null {
  if (!isExperienceFileName(name)) return null;

  const tokens = new Set(
    tokensFromFileName(name).filter((token) => !EXPERIENCE_WORDS.has(token))
  );
  const matches = (Object.keys(LANGUAGE_TOKENS) as AboutLanguage[]).filter((lang) =>
    LANGUAGE_TOKENS[lang].some((token) => tokens.has(token))
  );

  return matches.length === 1 ? matches[0] : null;
}

export function parseExperienceDocument(raw: string): DriveEvent[] {
  const text = raw
    .replace(/^\uFEFF/, '')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n');

  const lines = text
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line && !/^_{3,}$/.test(line) && fold(line) !== 'experiencia');

  const drafts: Array<{
    title: string;
    type?: string;
    date?: string;
    location?: string;
    description?: string;
    eventName?: string;
  }> = [];

  let current: (typeof drafts)[number] | null = null;

  const flush = () => {
    if (current) drafts.push(current);
    current = null;
  };

  for (const line of lines) {
    const label = matchLabel(line);
    if (label) {
      if (!current) current = { title: '' };
      if (label.key === 'type') current.type = label.value;
      if (label.key === 'date') current.date = label.value;
      if (label.key === 'location') current.location = label.value;
      if (label.key === 'description') current.description = label.value;
      if (label.key === 'eventName') current.eventName = label.value;
      continue;
    }

    flush();
    current = { title: line };
  }
  flush();

  return drafts
    .map((draft) =>
      event({
        title: draft.title || draft.eventName || '',
        type: draft.type || 'festival',
        date: draft.date || '',
        location: draft.location || '',
        description: draft.description || '',
      })
    )
    .filter((item): item is DriveEvent => item !== null)
    .slice(0, 100);
}

function matchLabel(
  line: string
): { key: keyof typeof LABELS; value: string } | null {
  const folded = fold(line);
  for (const key of Object.keys(LABELS) as Array<keyof typeof LABELS>) {
    for (const name of LABELS[key]) {
      const prefix = `${name}:`;
      if (!folded.startsWith(prefix)) continue;
      const value = line.slice(line.indexOf(':') + 1).trim();
      return { key, value };
    }
  }
  return null;
}

function event(input: {
  type: string;
  date: string;
  location: string;
  title: string;
  description: string;
}): DriveEvent | null {
  const title = cap(input.title.trim(), 300);
  const date = cap(input.date.trim(), 40);
  if (!title || !yearOf(date)) return null;

  return {
    id: `drive-${fold(title)}-${yearOf(date)}`,
    title,
    date,
    location: cap(input.location.trim(), 300),
    description: cap(input.description.trim(), 2000),
    type: normalizeType(input.type),
  };
}

export function yearOf(date: string): number {
  const match = date.match(/\d{4}/);
  return match ? Number(match[0]) : 0;
}

export function normalizeType(value: string): ExperienceType | string {
  const folded = fold(value);

  if (folded.includes('residencia') || folded.includes('residency')) return 'residency';
  if (folded.includes('convencion') || folded.includes('convention')) return 'convention';
  if (folded.includes('investigacion') || folded.includes('research') || folded.includes('pesquisa')) {
    return 'research';
  }
  if (
    folded.includes('espacio cultural') ||
    folded.includes('espaco cultural') ||
    folded.includes('programacion cultural') ||
    folded.includes('cultural space')
  ) {
    return 'cultural';
  }
  if (folded.includes('teatro') || folded.includes('theater')) return 'theater';
  if (folded.includes('artes escenicas') && !folded.includes('calle')) return 'theater';
  if (folded.includes('festival') || folded.includes('calle')) return 'festival';
  if (folded.includes('cultural')) return 'cultural';

  return TYPE_BY_EXACT[folded] ?? cap(value.trim(), 40);
}

const TYPE_BY_EXACT: Record<string, ExperienceType> = {
  festival: 'festival',
  teatro: 'theater',
  theater: 'theater',
  cultural: 'cultural',
  convencion: 'convention',
  convention: 'convention',
  investigacion: 'research',
  research: 'research',
  residencia: 'residency',
  residency: 'residency',
};

function cap(value: string, max: number): string {
  return value.length > max ? value.slice(0, max) : value;
}

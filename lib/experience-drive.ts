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

const TYPE_BY_LABEL: Record<string, ExperienceType> = {
  festival: 'festival',
  teatro: 'theater',
  theater: 'theater',
  'espacio cultural': 'cultural',
  'espaco cultural': 'cultural',
  'cultural space': 'cultural',
  cultural: 'cultural',
  convencion: 'convention',
  convention: 'convention',
  investigacion: 'research',
  research: 'research',
  pesquisa: 'research',
  residencia: 'residency',
  residency: 'residency',
};

const LABELS = {
  type: ['tipo', 'type', 'categoria', 'category'],
  date: ['ano', 'year', 'fecha', 'date'],
  location: ['lugar', 'location', 'cidade', 'city', 'donde'],
  title: ['titulo', 'title', 'nombre', 'name'],
  description: ['texto', 'descripcion', 'description'],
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
    .replace(/\r/g, '\n')
    .trim();

  if (!text) return [];

  return splitBlocks(text)
    .map(parseBlock)
    .filter((event): event is DriveEvent => event !== null)
    .slice(0, 100);
}

function splitBlocks(text: string): string[] {
  if (/\n\s*\n/.test(text)) {
    return text
      .split(/\n\s*\n/)
      .map((block) => block.trim())
      .filter(Boolean);
  }

  const lines = text.split('\n');
  const blocks: string[][] = [];
  let current: string[] = [];
  const startsEvent = /^(tipo|type|categoria|category)\s*:/i;

  for (const line of lines) {
    if (startsEvent.test(line.trim()) && current.some((item) => item.trim())) {
      blocks.push(current);
      current = [line];
    } else {
      current.push(line);
    }
  }

  if (current.some((item) => item.trim())) blocks.push(current);
  return blocks.map((block) => block.join('\n').trim()).filter(Boolean);
}

function parseBlock(block: string): DriveEvent | null {
  const lines = block
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
  if (lines.length === 0) return null;

  const piped = lines[0].match(/^(.+?)\s*\|\s*([^|]+?)\s*\|\s*(.+)$/);
  if (piped) {
    const title = lines[1]?.trim();
    if (!title) return null;
    return event({
      type: piped[1],
      date: piped[2],
      location: piped[3],
      title,
      description: lines.slice(2).join('\n'),
    });
  }

  const type = labeled(lines, LABELS.type);
  const date = labeled(lines, LABELS.date);
  const location = labeled(lines, LABELS.location);
  const title = labeled(lines, LABELS.title);
  const description = labeledRemainder(lines, LABELS.description);
  if (!type && !date && !title) return null;

  return event({
    type: type ?? 'festival',
    date: date ?? '',
    location: location ?? '',
    title: title ?? '',
    description,
  });
}

function labeled(lines: string[], names: string[]): string | null {
  const name = names.join('|');
  const pattern = new RegExp(`^(?:${name})\\s*:\\s*(.*)$`, 'i');
  for (const line of lines) {
    const match = fold(line).match(pattern);
    if (!match) continue;
    const original = line.slice(line.indexOf(':') + 1).trim();
    return original || null;
  }
  return null;
}

function labeledRemainder(lines: string[], names: string[]): string {
  const name = names.join('|');
  const pattern = new RegExp(`^(?:${name})\\s*:\\s*(.*)$`, 'i');
  const collected: string[] = [];
  let reading = false;

  for (const line of lines) {
    const match = fold(line).match(pattern);
    if (match) {
      reading = true;
      const original = line.slice(line.indexOf(':') + 1).trim();
      if (original) collected.push(original);
      continue;
    }
    if (!reading) continue;
    if (isAnyLabel(line)) break;
    collected.push(line.trim());
  }

  return collected.join('\n').trim();
}

function isAnyLabel(line: string): boolean {
  const folded = fold(line);
  return Object.values(LABELS).some((names) =>
    new RegExp(`^(?:${names.join('|')})\\s*:`).test(folded)
  );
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
  return TYPE_BY_LABEL[folded] ?? cap(value.trim(), 40);
}

function cap(value: string, max: number): string {
  return value.length > max ? value.slice(0, max) : value;
}

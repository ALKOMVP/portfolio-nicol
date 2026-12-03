import http from 'node:http';
import { createRequire } from 'node:module';

// Copia liviana del comportamiento de Cloudflare Functions para desarrollo local.
const ABOUT_SHORT = '1-x82bN0PjWHMfFnpRbbmxJz9yZ9AOuZn87vTudROeug';
const ABOUT_FULL = '1-y2SbKaBVctFJ5SESvQ9zyEjh9LxmmCpoSsCPaHVIc4';
const EXPERIENCE = '1-kHYmrr5Pt1cf8DUwfQpTeKsduybQrfKv82Bymu-4OU';

async function readDoc(id) {
  const response = await fetch(`https://docs.google.com/document/d/${id}/export?format=txt`);
  if (!response.ok) return null;
  const text = await response.text();
  if (!text.trim() || text.includes('<html')) return null;
  return text;
}

function fold(value) {
  return value
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function yearOf(date) {
  const match = String(date).match(/\d{4}/);
  return match ? Number(match[0]) : 0;
}

function normalizeType(value) {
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
  return value.trim().slice(0, 40);
}

function parseExperience(raw) {
  const lines = raw
    .replace(/^\uFEFF/, '')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line && !/^_{3,}$/.test(line) && fold(line) !== 'experiencia');

  const labels = {
    type: ['tipo de evento', 'tipo', 'type', 'categoria', 'category'],
    date: ['fecha', 'ano', 'year', 'date'],
    location: ['lugar', 'location', 'cidade', 'city', 'donde'],
    eventName: ['nombre del evento', 'nombre', 'name', 'titulo', 'title'],
    description: ['descripcion', 'texto', 'description'],
  };

  const matchLabel = (line) => {
    const folded = fold(line);
    for (const [key, names] of Object.entries(labels)) {
      for (const name of names) {
        if (!folded.startsWith(`${name}:`)) continue;
        return { key, value: line.slice(line.indexOf(':') + 1).trim() };
      }
    }
    return null;
  };

  const drafts = [];
  let current = null;
  const flush = () => {
    if (current) drafts.push(current);
    current = null;
  };

  for (const line of lines) {
    const label = matchLabel(line);
    if (label) {
      if (!current) current = { title: '' };
      current[label.key] = label.value;
      continue;
    }
    flush();
    current = { title: line };
  }
  flush();

  return drafts
    .map((draft) => {
      const title = (draft.title || draft.eventName || '').trim();
      const date = (draft.date || '').trim();
      if (!title || !yearOf(date)) return null;
      return {
        id: `drive-${fold(title)}-${yearOf(date)}`,
        title,
        date,
        location: (draft.location || '').trim(),
        description: (draft.description || '').trim(),
        type: normalizeType(draft.type || 'festival'),
      };
    })
    .filter(Boolean);
}

function formatFull(raw) {
  const lines = raw
    .replace(/^\uFEFF/, '')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
  if (!lines.length) return '';
  const body =
    lines[0].length < 90 && !/^Nicol Mena\b/i.test(lines[0]) ? lines.slice(1) : lines;
  return body.join('\n\n');
}

const server = http.createServer(async (req, res) => {
  const path = (req.url || '').split('?')[0].replace(/\/$/, '');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store');

  try {
    if (path === '/api/drive/about') {
      const [shortText, fullText] = await Promise.all([readDoc(ABOUT_SHORT), readDoc(ABOUT_FULL)]);
      const mini = (shortText || '').trim();
      const full = fullText ? formatFull(fullText) : '';
      res.end(JSON.stringify({ es: { mini, full } }));
      return;
    }

    if (path === '/api/drive/experience') {
      const text = await readDoc(EXPERIENCE);
      const events = text ? parseExperience(text) : [];
      res.end(JSON.stringify({ es: events }));
      return;
    }

    res.statusCode = 404;
    res.end(JSON.stringify({ error: 'not found' }));
  } catch (error) {
    res.statusCode = 500;
    res.end(JSON.stringify({ error: String(error) }));
  }
});

const port = Number(process.env.PORT || 3470);
server.listen(port, '127.0.0.1', () => {
  console.log(`local drive api on http://127.0.0.1:${port}`);
});

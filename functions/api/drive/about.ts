import { parseAboutDocument, type AboutCopy, type AboutLanguage } from '../../../lib/about-bio';
import { readPublicGoogleDoc } from '../../../lib/google-doc';

const DEFAULT_ABOUT_SHORT_DOC_ID = '1-x82bN0PjWHMfFnpRbbmxJz9yZ9AOuZn87vTudROeug';
const DEFAULT_ABOUT_FULL_DOC_ID = '1-y2SbKaBVctFJ5SESvQ9zyEjh9LxmmCpoSsCPaHVIc4';

export async function onRequestGet(context: {
  env: {
    GOOGLE_DRIVE_ABOUT_DOC_ID?: string;
    GOOGLE_DRIVE_ABOUT_FULL_DOC_ID?: string;
    GOOGLE_API_KEY?: string;
  };
}) {
  try {
    const apiKey = context.env.GOOGLE_API_KEY;
    const shortId = context.env.GOOGLE_DRIVE_ABOUT_DOC_ID || DEFAULT_ABOUT_SHORT_DOC_ID;
    const fullId = context.env.GOOGLE_DRIVE_ABOUT_FULL_DOC_ID || DEFAULT_ABOUT_FULL_DOC_ID;

    const [shortText, fullText] = await Promise.all([
      readPublicGoogleDoc(shortId, apiKey),
      readPublicGoogleDoc(fullId, apiKey),
    ]);

    if (!shortText && !fullText) {
      return json({ error: 'Could not read about Google Docs' }, 502);
    }

    const mini =
      (shortText && parseAboutDocument(shortText)?.mini) ||
      (fullText && parseAboutDocument(fullText)?.mini) ||
      '';

    const full = fullText ? formatFullBio(fullText) : '';

    if (!mini) {
      return json({ error: 'About short bio is empty' }, 502);
    }

    const bios: Partial<Record<AboutLanguage, AboutCopy>> = {
      es: { mini, full },
    };

    return json(bios, 200);
  } catch (error) {
    console.error('Error fetching about text from Google Drive:', error);
    return json({ error: 'Failed to fetch about text from Google Drive' }, 500);
  }
}

function formatFullBio(raw: string): string {
  const lines = raw
    .replace(/^\uFEFF/, '')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);

  if (lines.length === 0) return '';

  // La primera línea del documento largo es un título corto, no parte del cuerpo.
  const body =
    lines[0].length < 90 && !/^Nicol Mena\b/i.test(lines[0]) ? lines.slice(1) : lines;

  return body.join('\n\n').slice(0, 20000);
}

function json(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
      'Cache-Control': 'no-cache, no-store, must-revalidate',
      Pragma: 'no-cache',
      Expires: '0',
    },
  });
}

import type { AboutLanguage } from '../../../lib/about-bio';
import { parseExperienceDocument, type DriveEvent } from '../../../lib/experience-drive';
import { readPublicGoogleDoc } from '../../../lib/google-doc';

const DEFAULT_EXPERIENCE_DOC_ID = '1-kHYmrr5Pt1cf8DUwfQpTeKsduybQrfKv82Bymu-4OU';

export async function onRequestGet(context: {
  env: {
    GOOGLE_DRIVE_EXPERIENCE_DOC_ID?: string;
    GOOGLE_API_KEY?: string;
  };
}) {
  try {
    const apiKey = context.env.GOOGLE_API_KEY;
    const docId = context.env.GOOGLE_DRIVE_EXPERIENCE_DOC_ID || DEFAULT_EXPERIENCE_DOC_ID;
    const text = await readPublicGoogleDoc(docId, apiKey);

    if (!text) {
      return json({ error: 'Could not read experience Google Doc' }, 502);
    }

    const parsed = parseExperienceDocument(text);
    if (parsed.length === 0) {
      return json({ error: 'Experience Google Doc is empty or unreadable' }, 502);
    }

    const events: Partial<Record<AboutLanguage, DriveEvent[]>> = {
      es: parsed,
    };

    return json(events, 200);
  } catch (error) {
    console.error('Error fetching experience from Google Drive:', error);
    return json({ error: 'Failed to fetch experience from Google Drive' }, 500);
  }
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

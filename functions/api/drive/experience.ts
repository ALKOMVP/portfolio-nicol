import { languageFromFileName, type AboutLanguage } from '../../../lib/about-bio';
import {
  experienceLanguageFromFileName,
  isExperienceFileName,
  parseExperienceDocument,
  type DriveEvent,
} from '../../../lib/experience-drive';

interface DriveFile {
  id: string;
  name: string;
  mimeType: string;
}

const TEXT_MIME_TYPES = new Set([
  'application/vnd.google-apps.document',
  'text/plain',
  'text/markdown',
  'text/x-markdown',
]);

export async function onRequestGet(context: {
  env: {
    GOOGLE_DRIVE_EXPERIENCE_FOLDER_ID?: string;
    GOOGLE_DRIVE_ABOUT_FOLDER_ID?: string;
    GOOGLE_API_KEY?: string;
  };
}) {
  try {
    const dedicated = Boolean(context.env.GOOGLE_DRIVE_EXPERIENCE_FOLDER_ID);
    const folderId =
      context.env.GOOGLE_DRIVE_EXPERIENCE_FOLDER_ID || context.env.GOOGLE_DRIVE_ABOUT_FOLDER_ID;
    const apiKey = context.env.GOOGLE_API_KEY;

    if (!folderId) {
      return json({ error: 'GOOGLE_DRIVE_EXPERIENCE_FOLDER_ID not configured' }, 500);
    }

    const query = `'${folderId}' in parents and trashed=false`;
    const listUrl =
      'https://www.googleapis.com/drive/v3/files' +
      `?q=${encodeURIComponent(query)}` +
      '&fields=files(id,name,mimeType,modifiedTime)' +
      '&orderBy=modifiedTime desc' +
      '&pageSize=50' +
      (apiKey ? `&key=${encodeURIComponent(apiKey)}` : '');

    const listResponse = await fetch(listUrl);
    if (!listResponse.ok) {
      const details = await listResponse.text();
      console.error('Google Drive API error:', details);
      return json(
        {
          error: 'Failed to fetch experience from Google Drive',
          details,
          folderId,
          hasApiKey: !!apiKey,
        },
        listResponse.status
      );
    }

    const data = await listResponse.json();
    const files: DriveFile[] = (data.files || []).filter((file: DriveFile) =>
      TEXT_MIME_TYPES.has(file.mimeType)
    );

    const events: Partial<Record<AboutLanguage, DriveEvent[]>> = {};
    const unlabeled: DriveEvent[][] = [];

    for (const file of files) {
      const experienceNamed = isExperienceFileName(file.name);
      const languageNamed = languageFromFileName(file.name);
      if (!experienceNamed && !(dedicated && languageNamed)) continue;

      const text = await readDriveFile(file, apiKey);
      if (text == null) continue;

      const parsed = parseExperienceDocument(text);
      if (parsed.length === 0) continue;

      const language = experienceNamed
        ? experienceLanguageFromFileName(file.name)
        : languageNamed;

      if (!language) {
        unlabeled.push(parsed);
        continue;
      }

      if (!events[language]) events[language] = parsed;
    }

    if (!events.es && !events.en && !events.pt && unlabeled.length === 1) {
      events.es = unlabeled[0];
    }

    return json(events, 200);
  } catch (error) {
    console.error('Error fetching experience from Google Drive:', error);
    return json({ error: 'Failed to fetch experience from Google Drive' }, 500);
  }
}

async function readDriveFile(file: DriveFile, apiKey?: string): Promise<string | null> {
  const key = apiKey ? `&key=${encodeURIComponent(apiKey)}` : '';
  const url =
    file.mimeType === 'application/vnd.google-apps.document'
      ? `https://www.googleapis.com/drive/v3/files/${file.id}/export?mimeType=text/plain${key}`
      : `https://www.googleapis.com/drive/v3/files/${file.id}?alt=media${key}`;

  const response = await fetch(url);
  if (!response.ok) {
    console.error(`No se pudo leer ${file.name}:`, response.status, await response.text());
    return null;
  }

  return response.text();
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

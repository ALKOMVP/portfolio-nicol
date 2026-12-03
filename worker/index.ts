/// <reference types="@cloudflare/workers-types" />

import { onRequestPost as contactPost } from '../functions/api/contact';
import { onRequestGet as aboutGet } from '../functions/api/drive/about';
import { onRequestGet as experienceGet } from '../functions/api/drive/experience';
import { onRequestGet as homeVideosGet } from '../functions/api/drive/home-videos';
import { onRequestGet as photosGet } from '../functions/api/drive/photos';
import { onRequestGet as videosGet } from '../functions/api/drive/videos';

type Env = {
  ASSETS: Fetcher;
  GOOGLE_API_KEY?: string;
  GOOGLE_DRIVE_ABOUT_DOC_ID?: string;
  GOOGLE_DRIVE_ABOUT_FULL_DOC_ID?: string;
  GOOGLE_DRIVE_EXPERIENCE_DOC_ID?: string;
  GOOGLE_DRIVE_ABOUT_FOLDER_ID?: string;
  GOOGLE_DRIVE_EXPERIENCE_FOLDER_ID?: string;
  GOOGLE_DRIVE_PHOTOS_FOLDER_ID?: string;
  GOOGLE_DRIVE_FOLDER_ID?: string;
  GOOGLE_DRIVE_HOME_FOLDER_ID?: string;
  FORMSPREE_URL?: string;
};

type PagesContext = {
  request: Request;
  env: Env;
};

type PagesHandler = (context: PagesContext) => Promise<Response> | Response;

const getRoutes: Array<{ match: RegExp; handler: PagesHandler }> = [
  { match: /^\/api\/drive\/about\/?$/, handler: aboutGet as PagesHandler },
  { match: /^\/api\/drive\/experience\/?$/, handler: experienceGet as PagesHandler },
  { match: /^\/api\/drive\/photos\/?$/, handler: photosGet as PagesHandler },
  { match: /^\/api\/drive\/videos\/?$/, handler: videosGet as PagesHandler },
  { match: /^\/api\/drive\/home-videos\/?$/, handler: homeVideosGet as PagesHandler },
];

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const { pathname } = new URL(request.url);

    if (pathname === '/api/contact' || pathname === '/api/contact/') {
      if (request.method !== 'POST') {
        return new Response(JSON.stringify({ error: 'Method not allowed' }), {
          status: 405,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      return contactPost({ request, env } as never);
    }

    if (request.method === 'GET' || request.method === 'HEAD') {
      for (const route of getRoutes) {
        if (!route.match.test(pathname)) continue;
        const response = await route.handler({ request, env });
        return request.method === 'HEAD' ? new Response(null, response) : response;
      }
    }

    if (pathname.startsWith('/api/')) {
      return new Response(JSON.stringify({ error: 'Not found' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    return env.ASSETS.fetch(request);
  },
};

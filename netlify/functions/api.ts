/* The whole house as one serverless function.
   Netlify rewrites /api/* and /media/* here; serverless-http hands the event to
   the very same Express app the laptop runs, so there is one code path.

   The flag has to be set before the server module is imported, or it would try
   to open a port inside the function. That is why the import is deferred. */
import serverless from 'serverless-http';
import type { Handler } from 'aws-lambda';

type ServerModule = typeof import('../../server/index.js');

let loaded: Promise<{ wrapped: Handler }> | null = null;

function load(): Promise<{ wrapped: Handler }> {
  if (!loaded) {
    process.env.HEARTSPACE_FUNCTION = '1';
    loaded = import('../../server/index.js').then(async (mod: ServerModule) => {
      await mod.prepareOnce();
      /* without this, every photo leaves as text and arrives as rubble */
      const wrapped = serverless(mod.app, {
        binary: ['image/*', 'font/*', 'audio/*', 'video/*', 'application/octet-stream'],
      }) as unknown as Handler;
      return { wrapped };
    });
  }
  return loaded;
}

/* Netlify hands a rewritten request to a function with its own path, for
   example /.netlify/functions/api/state. Express only knows /api/state, so the
   original URL is put back before the app sees it. */
function originalPath(event: Parameters<Handler>[0]): string {
  const raw = (event as { rawUrl?: string }).rawUrl;
  if (raw) {
    try {
      return new URL(raw).pathname;
    } catch {
      /* fall through to the literal path */
    }
  }
  const m = (event.path ?? '').match(/^\/\.netlify\/functions\/[^/]+(\/.*)?$/);
  return m ? m[1] || '/' : event.path ?? '/';
}

export const handler: Handler = async (event, context) => {
  const { wrapped } = await load();
  const path = originalPath(event);
  event.path = path;
  if (event.requestContext) event.requestContext.path = path;
  return wrapped(event, context);
};

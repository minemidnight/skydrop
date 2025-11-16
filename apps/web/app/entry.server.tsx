/**
 * Custom entry.server for SPA mode with React Router v7
 *
 * Provides proper ServerRouter context for prerendering while avoiding
 * SSR errors from components that don't expect server-side rendering.
 */
import type { EntryContext } from 'react-router';
import { ServerRouter } from 'react-router';
import { renderToString } from 'react-dom/server';
import { isbot } from 'isbot';

export default function handleRequest(
  request: Request,
  responseStatusCode: number,
  responseHeaders: Headers,
  routerContext: EntryContext,
  loadContext: unknown
) {
  // Render the app with ServerRouter to provide proper context
  const html = renderToString(
    <ServerRouter context={routerContext} url={request.url} />
  );

  responseHeaders.set('Content-Type', 'text/html');

  return new Response('<!DOCTYPE html>' + html, {
    headers: responseHeaders,
    status: responseStatusCode,
  });
}

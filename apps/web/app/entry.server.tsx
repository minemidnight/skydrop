/**
 * Custom entry.server for pure SPA mode
 *
 * Returns a minimal HTML shell without server-rendering React components.
 * This avoids SSR context errors while still providing the necessary script tags.
 */
import type { EntryContext } from 'react-router';

export default function handleRequest(
  request: Request,
  responseStatusCode: number,
  responseHeaders: Headers,
  routerContext: EntryContext,
  loadContext: unknown
) {
  // Get the asset manifest from the router context
  const { manifest, routeModules } = routerContext;

  // Build script tags for client-side hydration
  const scriptTags = Object.values(manifest.routes)
    .flatMap((route: any) => [
      route.module && `<link rel="modulepreload" href="${route.module}" />`,
      ...(route.imports || []).map((imp: string) => `<link rel="modulepreload" href="${imp}" />`),
    ])
    .filter(Boolean)
    .join('\n    ');

  const html = `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>SkyDrop - Find Your Perfect Skydiving Dropzone</title>
    <meta name="description" content="Discover and explore skydiving dropzones worldwide" />
    ${manifest.url ? `<link rel="manifest" href="${manifest.url}" />` : ''}
    ${manifest.entry.css?.map((href: string) => `<link rel="stylesheet" href="${href}" />`).join('\n    ') || ''}
    ${scriptTags}
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="${manifest.entry.module}"></script>
  </body>
</html>`;

  responseHeaders.set('Content-Type', 'text/html');

  return new Response(html, {
    headers: responseHeaders,
    status: responseStatusCode,
  });
}

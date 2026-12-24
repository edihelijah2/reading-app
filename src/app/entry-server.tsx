import { StrictMode } from 'react';
import { renderToString } from 'react-dom/server';
import {
  createStaticHandler,
  createStaticRouter,
  StaticRouterProvider,
} from 'react-router';
import { createRoutes } from './routes';
import { documentTitle } from './title';

export { APP_NAME } from './config';
export { getPrerenderPaths } from './paths';

export async function render(path: string): Promise<{ html: string; title: string }> {
  const handler = createStaticHandler(createRoutes());
  const context = await handler.query(new Request(new URL(path, 'http://localhost')));
  if (context instanceof Response) {
    throw new Error(`Cannot pre-render ${path}: got a ${context.status} response`);
  }
  if (context.statusCode !== 200) {
    throw new Error(`Cannot pre-render ${path}: status ${context.statusCode}`);
  }
  const router = createStaticRouter(handler.dataRoutes, context);
  const html = renderToString(
    <StrictMode>
      {/* hydrate={false} stops React Router from emitting an inline script. */}
      <StaticRouterProvider router={router} context={context} hydrate={false} />
    </StrictMode>,
  );
  return { html, title: documentTitle(context.matches.map((match) => match.route)) };
}

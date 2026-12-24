import { StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { createBrowserRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import './app.css';
import { loadMatchedRoutes } from './load-matched-routes';
import { normalizePath } from './paths';
import { createRoutes } from './routes';

async function start(container: HTMLElement): Promise<void> {
  const routes = createRoutes();
  const { pathname } = window.location;
  const isPrerendered = container.dataset.prerendered === normalizePath(pathname);
  try {
    await loadMatchedRoutes(routes, pathname);
  } catch (error) {
    // Keep the readable pre-rendered page. Without one, carry on so that the
    // router retries and shows its error page.
    if (isPrerendered) throw error;
  }

  const app = (
    <StrictMode>
      <RouterProvider router={createBrowserRouter(routes)} />
    </StrictMode>
  );

  // Hydrate only HTML that was pre-rendered for this URL. The dev server and the
  // 404.html fallback have no such HTML, so they render from scratch.
  if (isPrerendered) {
    hydrateRoot(container, app);
  } else {
    container.replaceChildren();
    createRoot(container).render(app);
  }
}

const container = document.getElementById('root');
if (!container) throw new Error('Missing #root element');
void start(container);

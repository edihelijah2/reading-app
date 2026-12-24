// The end-to-end tests run a production build, where React does not report every
// mismatch. This runs React's development checks over the same server/client pair.
import { StrictMode, act } from 'react';
import { hydrateRoot, type Root } from 'react-dom/client';
import { createBrowserRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { render as renderOnServer } from './entry-server';
import { loadMatchedRoutes } from './load-matched-routes';
import { getPrerenderPaths } from './paths';
import { createRoutes } from './routes';

let root: Root | undefined;

afterEach(() => {
  act(() => root?.unmount());
  vi.restoreAllMocks();
});

describe('hydration', () => {
  it.each(getPrerenderPaths())('%s hydrates without warnings', async (path) => {
    const { html } = await renderOnServer(path);
    expect(html).not.toContain('<script');

    window.history.replaceState(null, '', path);
    const container = document.body.appendChild(document.createElement('div'));
    container.innerHTML = html;
    const serverHeading = container.querySelector('h1');
    const errors = vi.spyOn(console, 'error');
    const recoverable = vi.fn();

    const routes = createRoutes();
    await loadMatchedRoutes(routes, path);
    act(() => {
      root = hydrateRoot(
        container,
        <StrictMode>
          <RouterProvider router={createBrowserRouter(routes)} />
        </StrictMode>,
        { onRecoverableError: recoverable },
      );
    });

    expect(errors).not.toHaveBeenCalled();
    expect(recoverable).not.toHaveBeenCalled();
    expect(container.querySelector('h1')).toBe(serverHeading);
  });
});

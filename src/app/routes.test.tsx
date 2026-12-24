import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createMemoryRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { describe, expect, it } from 'vitest';
import { APP_NAME } from './config';
import { loadMatchedRoutes } from './load-matched-routes';
import { createRoutes } from './routes';

/** Loads the page module first, as the client entry does. */
async function renderAt(path: string) {
  const routes = createRoutes();
  await loadMatchedRoutes(routes, path);
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(<RouterProvider router={router} />);
}

describe('routes', () => {
  it.each([
    ['/', 'Learn'],
    ['/lesson/x', 'Lesson'],
    ['/readiness', 'Readiness'],
    ['/printables', 'Printables'],
    ['/privacy', 'Privacy & Safety'],
    ['/nope', 'Page not found'],
  ])('%s shows its heading and title', async (path, heading) => {
    await renderAt(path);
    expect(
      await screen.findByRole('heading', { level: 1, name: heading }),
    ).toBeInTheDocument();
    // The title is set in an effect, which can run after the heading appears.
    await waitFor(() => expect(document.title).toBe(`${heading} | ${APP_NAME}`));
  });

  it('has the agreed navigation and footer links', async () => {
    await renderAt('/');
    const nav = await screen.findByRole('navigation', { name: 'Main' });
    const links = [...nav.querySelectorAll('a')].map((link) => [
      link.textContent,
      link.getAttribute('href'),
    ]);
    expect(links).toEqual([
      ['Learn', '/'],
      ['Readiness', '/readiness'],
      ['Printables', '/printables'],
      ['Privacy & Safety', '/privacy'],
      ['Start Learning', '/readiness'],
    ]);
    expect(screen.getByRole('contentinfo').querySelector('a')).toHaveAttribute(
      'href',
      '/privacy',
    );
  });

  it('moves focus to the heading after navigation, not on first load', async () => {
    await renderAt('/');
    await screen.findByRole('heading', { level: 1, name: 'Learn' });
    expect(document.body).toHaveFocus();

    fireEvent.click(screen.getByRole('link', { name: 'Printables' }));

    const printables = await screen.findByRole('heading', {
      level: 1,
      name: 'Printables',
    });
    await waitFor(() => expect(printables).toHaveFocus());
  });
});

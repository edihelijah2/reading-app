import { fireEvent, render, screen } from '@testing-library/react';
import { createMemoryRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { describe, expect, it } from 'vitest';
import { APP_NAME } from './config';
import { createRoutes } from './routes';

function renderAt(path: string) {
  const router = createMemoryRouter(createRoutes(), { initialEntries: [path] });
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
    renderAt(path);
    expect(
      await screen.findByRole('heading', { level: 1, name: heading }),
    ).toBeInTheDocument();
    expect(document.title).toBe(`${heading} | ${APP_NAME}`);
  });

  it('has the agreed navigation and footer links', async () => {
    renderAt('/');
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
    renderAt('/');
    await screen.findByRole('heading', { level: 1, name: 'Learn' });
    expect(document.body).toHaveFocus();

    fireEvent.click(screen.getByRole('link', { name: 'Printables' }));

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Printables' }),
    ).toHaveFocus();
  });
});

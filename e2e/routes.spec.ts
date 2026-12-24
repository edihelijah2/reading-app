import { expect, test as base, type Page } from '@playwright/test';
import { APP_NAME } from '../src/app/config.ts';

// Every test fails on console errors, uncaught errors, or a request to another origin.
const test = base.extend<{ problems: string[] }>({
  problems: [
    async ({ page, baseURL }, use) => {
      const problems: string[] = [];
      const origin = new URL(baseURL ?? '').origin;
      page.on('console', (message) => {
        if (message.type() !== 'error') return;
        // Missing files are caught from their responses below, because browsers
        // disagree on the location they report for this message.
        if (/Failed to load resource.*\b404\b/.test(message.text())) return;
        problems.push(`console: ${message.text()}`);
      });
      page.on('response', (response) => {
        // A static host answers unlisted URLs with 404.html and status 404, so only
        // the page itself may be a 404.
        if (response.status() === 404 && !response.request().isNavigationRequest()) {
          problems.push(`missing file: ${response.url()}`);
        }
      });
      page.on('pageerror', (error) => problems.push(`error: ${error.message}`));
      page.context().on('request', (request) => {
        const url = new URL(request.url());
        if (url.origin !== origin) problems.push(`external request: ${url.href}`);
      });
      await use(problems);
      expect(problems).toEqual([]);
    },
    { auto: true },
  ],
});

const fixedRoutes = [
  { path: '/', heading: 'Learn' },
  { path: '/readiness', heading: 'Readiness' },
  { path: '/printables', heading: 'Printables' },
  { path: '/privacy', heading: 'Privacy & Safety' },
];

const heading = (page: Page) => page.getByRole('heading', { level: 1 });

/** Resolves once the client app has taken over the page. */
async function waitForApp(page: Page) {
  await page.waitForFunction(() => {
    const h1 = document.querySelector('h1');
    return h1 !== null && Object.keys(h1).some((key) => key.startsWith('__react'));
  });
}

async function expectPage(page: Page, text: string) {
  await waitForApp(page);
  await expect(heading(page)).toHaveText(text);
  await expect(page).toHaveTitle(`${text} | ${APP_NAME}`);
  await page.waitForLoadState('networkidle');
}

for (const route of fixedRoutes) {
  test(`${route.path} opens directly`, async ({ page }) => {
    const response = await page.goto(route.path);
    expect(response?.status()).toBe(200);
    await expectPage(page, route.heading);
  });

  test(`${route.path} has its content without JavaScript`, async ({
    browser,
    baseURL,
  }) => {
    const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
    const page = await context.newPage();
    await page.goto(route.path);
    await expect(heading(page)).toHaveText(route.heading);
    await expect(page).toHaveTitle(`${route.heading} | ${APP_NAME}`);
    await context.close();
  });
}

test('a trailing slash and a query string still hydrate', async ({ page }) => {
  await page.goto('/printables/?stage=x');
  await expectPage(page, 'Printables');
});

test('a lesson deep link renders through 404.html', async ({ page }) => {
  await page.goto('/lesson/x');
  await expectPage(page, 'Lesson');
});

test('an unknown URL shows the not-found page', async ({ page }) => {
  const response = await page.goto('/no/such/page');
  expect(response?.status()).toBe(404);
  await expectPage(page, 'Page not found');
});

test('client navigation updates the title and focuses the heading', async ({ page }) => {
  await page.goto('/');
  await expectPage(page, 'Learn');
  await expect(heading(page)).not.toBeFocused();
  await page.evaluate(() => Object.assign(window, { sameDocument: true }));
  const nav = page.getByRole('navigation', { name: 'Main' });

  for (const [link, text] of [
    ['Printables', 'Printables'],
    ['Privacy & Safety', 'Privacy & Safety'],
    ['Start Learning', 'Readiness'],
    ['Learn', 'Learn'],
  ] as const) {
    await nav.getByRole('link', { name: link, exact: true }).click();
    await expectPage(page, text);
    await expect(heading(page)).toBeFocused();
  }

  await page.getByRole('contentinfo').getByRole('link').click();
  await expect(heading(page)).toHaveText('Privacy & Safety');
  await page.goBack();
  await expect(heading(page)).toHaveText('Learn');
  await expect(heading(page)).toBeFocused();
  expect(await page.evaluate(() => 'sameDocument' in window)).toBe(true);
});

test('the skip link moves focus to the main content', async ({ page }) => {
  await page.goto('/');
  await expectPage(page, 'Learn');
  const skipLink = page.getByRole('link', { name: 'Skip to main content' });
  await skipLink.focus();
  await expect(skipLink).toBeInViewport();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('main')).toBeFocused();
});

test('built HTML has no inline scripts', async ({ request }) => {
  for (const path of [...fixedRoutes.map((route) => route.path), '/404.html']) {
    const html = await (await request.get(path)).text();
    const scripts = html.match(/<script\b[^>]*>/g) ?? [];
    expect(scripts.length).toBeGreaterThan(0);
    for (const script of scripts) expect(script).toContain('src="/');
  }
});

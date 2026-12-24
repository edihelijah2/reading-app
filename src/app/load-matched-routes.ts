import { matchRoutes, type RouteObject } from 'react-router';

/**
 * Loads the lazy modules for one URL before the router is created. Without this,
 * the first client render would not match the pre-rendered HTML.
 */
export async function loadMatchedRoutes(
  routes: RouteObject[],
  pathname: string,
): Promise<void> {
  const matches = matchRoutes(routes, pathname) ?? [];
  await Promise.all(
    matches.map(async ({ route }) => {
      if (typeof route.lazy !== 'function') return;
      Object.assign(route, await route.lazy(), { lazy: undefined });
    }),
  );
}

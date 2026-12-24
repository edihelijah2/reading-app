import { APP_NAME } from './config';

/** Data attached to a route through its `handle` property. */
export interface RouteHandle {
  title: string;
}

function hasTitle(handle: unknown): handle is RouteHandle {
  return (
    typeof handle === 'object' &&
    handle !== null &&
    'title' in handle &&
    typeof handle.title === 'string'
  );
}

/** Builds the document title from the handles of the matched routes. */
export function documentTitle(matches: readonly { handle?: unknown }[]): string {
  const handle = matches.map((match) => match.handle).findLast(hasTitle);
  return handle ? `${handle.title} | ${APP_NAME}` : APP_NAME;
}

import { PageHeading } from './PageHeading';

/** Shown if a page fails to load or render, for example after a lost connection. */
export function RouteError() {
  return (
    <main>
      <PageHeading>Something went wrong</PageHeading>
      <p>
        <a href="/">Reload the home page</a>
      </p>
    </main>
  );
}

import { useEffect, useRef } from 'react';
import {
  Link,
  NavLink,
  Outlet,
  ScrollRestoration,
  useLocation,
  useMatches,
} from 'react-router';
import { APP_NAME } from '../config';
import { documentTitle } from '../title';

const MAIN_ID = 'main';

/** Sets the document title and, after client navigation, focuses the page heading. */
function useRouteAnnouncement(): void {
  const { pathname } = useLocation();
  const title = documentTitle(useMatches());
  const previousPathname = useRef(pathname);

  useEffect(() => {
    document.title = title;
  }, [title]);

  useEffect(() => {
    // Do not move focus on the first load.
    if (previousPathname.current === pathname) return;
    previousPathname.current = pathname;
    document.querySelector<HTMLElement>(`#${MAIN_ID} h1`)?.focus({ preventScroll: true });
  }, [pathname]);
}

export function AppShell() {
  useRouteAnnouncement();

  return (
    <>
      <a className="skip-link" href={`#${MAIN_ID}`}>
        Skip to main content
      </a>
      <header>
        <p>{APP_NAME}</p>
        <nav aria-label="Main">
          <ul>
            <li>
              <NavLink to="/" end>
                Learn
              </NavLink>
            </li>
            <li>
              <NavLink to="/readiness">Readiness</NavLink>
            </li>
            <li>
              <NavLink to="/printables">Printables</NavLink>
            </li>
            <li>
              <NavLink to="/privacy">Privacy &amp; Safety</NavLink>
            </li>
            <li>
              {/* Temporary target. Task 1.3 adds the real rule: first unfinished
                  lesson in the current stage, then the next stage; first-time
                  visitors go to Readiness. */}
              <Link className="primary-link" to="/readiness">
                Start Learning
              </Link>
            </li>
          </ul>
        </nav>
      </header>
      <main id={MAIN_ID} tabIndex={-1}>
        <Outlet />
      </main>
      <footer>
        <Link to="/privacy">Privacy &amp; Safety</Link>
      </footer>
      <ScrollRestoration />
    </>
  );
}

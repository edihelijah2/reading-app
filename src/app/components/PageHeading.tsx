import type { ReactNode } from 'react';

/** The page's only h1. It is focusable so that focus can move to it on navigation. */
export function PageHeading({ children }: { children: ReactNode }) {
  return <h1 tabIndex={-1}>{children}</h1>;
}

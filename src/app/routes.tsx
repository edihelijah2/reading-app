import type { RouteObject } from 'react-router';
import { AppShell } from './components/AppShell';
import { RouteError } from './components/RouteError';
import type { RouteHandle } from './title';

function page(title: string): { handle: RouteHandle } {
  return { handle: { title } };
}

/**
 * Returns a fresh route tree. Loading a lazy route changes the objects in place,
 * so callers must not share one tree.
 */
export function createRoutes(): RouteObject[] {
  return [
    {
      path: '/',
      Component: AppShell,
      ErrorBoundary: RouteError,
      children: [
        { index: true, ...page('Learn'), lazy: () => import('./pages/LearnPage') },
        {
          path: 'lesson/:lessonId',
          ...page('Lesson'),
          lazy: () => import('./pages/LessonPage'),
        },
        {
          path: 'readiness',
          ...page('Readiness'),
          lazy: () => import('./pages/ReadinessPage'),
        },
        {
          path: 'printables',
          ...page('Printables'),
          lazy: () => import('./pages/PrintablesPage'),
        },
        {
          path: 'privacy',
          ...page('Privacy & Safety'),
          lazy: () => import('./pages/PrivacyPage'),
        },
        {
          path: '*',
          ...page('Page not found'),
          lazy: () => import('./pages/NotFoundPage'),
        },
      ],
    },
  ];
}

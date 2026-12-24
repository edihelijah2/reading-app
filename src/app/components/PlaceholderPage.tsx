import { PageHeading } from './PageHeading';

export function PlaceholderPage({ heading }: { heading: string }) {
  return (
    <>
      <PageHeading>{heading}</PageHeading>
      <p>This page is not built yet.</p>
    </>
  );
}

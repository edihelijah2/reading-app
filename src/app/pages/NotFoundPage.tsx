import { Link } from 'react-router';
import { PageHeading } from '../components/PageHeading';

export function Component() {
  return (
    <>
      <PageHeading>Page not found</PageHeading>
      <p>
        There is no page at this address. <Link to="/">Go to Learn</Link>
      </p>
    </>
  );
}

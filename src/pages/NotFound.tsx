import { Link } from 'react-router-dom';
import { EmptyState } from '../components/ui';

export default function NotFound() {
  return (
    <section className="section">
      <div className="container">
        <EmptyState icon="search" title="Page not found">
          <p>That page doesn’t exist or has moved.</p>
          <Link to="/" className="btn btn-primary">Return to Home</Link>
        </EmptyState>
      </div>
    </section>
  );
}

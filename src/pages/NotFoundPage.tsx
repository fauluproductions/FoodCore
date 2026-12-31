import { Link } from 'react-router-dom';
import { SEOHead } from '../components/SEOHead';

export function NotFoundPage() {
  return (
    <>
      <SEOHead title="Page Not Found | Harvest Kitchen & Grill" description="The requested page could not be found." />
      <section className="max-w-xl mx-auto px-5 py-24 text-center">
        <p className="text-xs fc-muted mb-2">Error 404</p>
        <h1 className="font-display text-4xl font-semibold mb-4">We couldn’t find that page</h1>
        <p className="fc-muted text-sm mb-8">
          The link may have moved or been typed incorrectly. Explore our menu or return to the homepage.
        </p>
        <div className="flex items-center justify-center gap-3">
          <Link to="/" className="fc-btn-primary px-6 py-2.5 text-sm font-semibold">Return Home</Link>
          <Link to="/menu" className="fc-btn-secondary px-6 py-2.5 text-sm font-semibold">Browse Menu</Link>
        </div>
      </section>
    </>
  );
}

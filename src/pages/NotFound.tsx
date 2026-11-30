import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight } from 'lucide-react';

export default function NotFound() {
  return (
    <main className="commerce-page not-found-page">
      <div className="not-found-page__content">
        <p className="commerce-eyebrow">A LITTLE OFF THE MAP</p>
        <span className="not-found-page__code">404</span>
        <h1>This page has moved on.</h1>
        <p>Let’s get you back to something good. The collection is just around the corner.</p>
        <div>
          <Link className="home-primary-link" to="/products">Browse the collection <ArrowRight aria-hidden="true" /></Link>
          <Link className="not-found-page__back" to="/"><ArrowLeft aria-hidden="true" /> Back home</Link>
        </div>
      </div>
    </main>
  );
}

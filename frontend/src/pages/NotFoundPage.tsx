import React from 'react';
import { Link } from 'react-router-dom';

export const NotFoundPage: React.FC = () => {
  return (
    <div className="container py-5 text-center">
      <div className="py-5">
        <h1 className="display-1 fw-bold text-primary">404</h1>
        <h3 className="fw-bold mb-3">Page Not Found</h3>
        <p className="text-muted mb-4">
          The requested page could not be located in CareBridge AI.
        </p>
        <Link to="/" className="btn btn-primary fw-semibold px-4">
          <i className="bi bi-house-door me-1"></i> Return Home
        </Link>
      </div>
    </div>
  );
};

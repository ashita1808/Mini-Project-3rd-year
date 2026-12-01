import React from 'react';
import { Link } from 'react-router-dom';

export const Footer: React.FC = () => (
  <footer className="app-footer">
    <div className="container">
      <div className="footer-main">
        <Link className="footer-brand" to="/">
          <span className="brand-mark"><i className="bi bi-heart-pulse-fill" /></span>
          <span className="brand-name">CareBridge<span> AI</span></span>
        </Link>
        <p>Thoughtful recovery support, connecting patients and care teams beyond the hospital.</p>
        <div className="footer-links">
          <Link to="/login/patient">Patient portal</Link>
          <Link to="/login/hospital">Hospital staff</Link>
          <a href="mailto:support@carebridge.ai">Contact</a>
        </div>
      </div>
      <div className="footer-bottom">
        <span>© {new Date().getFullYear()} CareBridge AI</span>
        <span><i className="bi bi-shield-check me-1" /> Built for more connected care</span>
      </div>
    </div>
  </footer>
);

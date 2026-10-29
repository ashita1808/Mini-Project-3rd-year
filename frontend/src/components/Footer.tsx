import React from 'react';

export const Footer: React.FC = () => {
  return (
    <footer className="mt-auto py-4 text-muted border-top border-0" style={{ background: 'rgba(255,255,255,0.55)' }}>
      <div className="container">
        <div className="row gy-3 align-items-center">
          <div className="col-12 text-center">
            <span className="text-primary fw-bold">CareBridge AI</span>
          </div>
        </div>
      </div>
    </footer>
  );
};

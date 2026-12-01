import React from 'react';
import { Outlet } from 'react-router-dom';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';

export const MainLayout: React.FC = () => {
  return (
    <div className="app-shell d-flex flex-column min-vh-100">
      <Navbar />
      <main className="app-main flex-grow-1">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
};

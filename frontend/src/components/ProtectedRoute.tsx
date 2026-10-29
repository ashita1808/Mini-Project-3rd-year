import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { UserRole } from '../types';

interface ProtectedRouteProps {
  children: React.ReactElement;
  allowedRole?: UserRole;
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children, allowedRole }) => {
  const { isAuthenticated, session } = useAuth();
  const location = useLocation();

  if (!isAuthenticated) {
    const redirectPath = allowedRole === 'hospital_staff' ? '/login/hospital' : '/login/patient';
    return <Navigate to={redirectPath} state={{ from: location }} replace />;
  }

  if (allowedRole && session?.role !== allowedRole) {
    const fallbackPath = session?.role === 'hospital_staff' ? '/hospital/dashboard' : '/patient/dashboard';
    return <Navigate to={fallbackPath} replace />;
  }

  return children;
};

import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './hooks/useAuth';
import { MainLayout } from './layouts/MainLayout';
import { ProtectedRoute } from './components/ProtectedRoute';

import { LandingPage } from './pages/LandingPage';
import { PatientLoginPage } from './pages/PatientLoginPage';
import { PatientRegisterPage } from './pages/PatientRegisterPage';
import { HospitalLoginPage } from './pages/HospitalLoginPage';
import { PatientDashboardPage } from './pages/PatientDashboardPage';
import { DailyCheckInPage } from './pages/DailyCheckInPage';
import { HospitalDashboardPage } from './pages/HospitalDashboardPage';
import { PatientDetailsPage } from './pages/PatientDetailsPage';
import { NotFoundPage } from './pages/NotFoundPage';

export const App: React.FC = () => {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<MainLayout />}>
            {/* Public Entry Routes */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/login/patient" element={<PatientLoginPage />} />
            <Route path="/register/patient" element={<PatientRegisterPage />} />
            <Route
              path="/register/hospital"
              element={<PatientRegisterPage initialAccountType="hospital" />}
            />
            <Route path="/login/hospital" element={<HospitalLoginPage />} />

            {/* Protected Patient Routes */}
            <Route
              path="/patient/dashboard"
              element={
                <ProtectedRoute allowedRole="patient">
                  <PatientDashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/patient/checkin"
              element={
                <ProtectedRoute allowedRole="patient">
                  <DailyCheckInPage />
                </ProtectedRoute>
              }
            />

            {/* Protected Hospital Staff Routes */}
            <Route
              path="/hospital/dashboard"
              element={
                <ProtectedRoute allowedRole="hospital_staff">
                  <HospitalDashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/hospital/patient/:id"
              element={
                <ProtectedRoute allowedRole="hospital_staff">
                  <PatientDetailsPage />
                </ProtectedRoute>
              }
            />

            {/* Catch-all 404 */}
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
};

export default App;

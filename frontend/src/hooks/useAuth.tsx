import React, { createContext, useContext, useState, useEffect } from 'react';
import { AuthSession } from '../types';
import { authService } from '../services/authService';

interface AuthContextType {
  session: AuthSession | null;
  isAuthenticated: boolean;
  isPatient: boolean;
  isHospitalStaff: boolean;
  login: (email: string, pass: string) => Promise<AuthSession>;
  registerPatient: (payload: Parameters<typeof authService.registerPatient>[0]) => Promise<AuthSession>;
  registerHospital: (payload: Parameters<typeof authService.registerHospital>[0]) => Promise<AuthSession>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [session, setSession] = useState<AuthSession | null>(() => authService.getStoredSession());

  useEffect(() => {
    const handleAuthExpired = () => {
      setSession(null);
    };
    window.addEventListener('carebridge_auth_expired', handleAuthExpired);
    return () => window.removeEventListener('carebridge_auth_expired', handleAuthExpired);
  }, []);

  const login = async (email: string, pass: string) => {
    const newSession = await authService.login(email, pass);
    setSession(newSession);
    return newSession;
  };

  const registerPatient = async (
    payload: Parameters<typeof authService.registerPatient>[0]
  ) => {
    const newSession = await authService.registerPatient(payload);
    setSession(newSession);
    return newSession;
  };

  const registerHospital = async (
    payload: Parameters<typeof authService.registerHospital>[0]
  ) => {
    const newSession = await authService.registerHospital(payload);
    setSession(newSession);
    return newSession;
  };

  const logout = async () => {
    await authService.logout();
    setSession(null);
  };

  const isAuthenticated = !!session?.token;
  const isPatient = session?.role === 'patient';
  const isHospitalStaff = session?.role === 'hospital_staff';

  return (
    <AuthContext.Provider
      value={{
        session,
        isAuthenticated,
        isPatient,
        isHospitalStaff,
        login,
        registerPatient,
        registerHospital,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

import apiClient from './api';
import { AuthSession } from '../types';

const SESSION_KEY = 'carebridge_session';

export const authService = {
  getStoredSession(): AuthSession | null {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  },

  saveSession(session: AuthSession): void {
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  },

  clearSession(): void {
    localStorage.removeItem(SESSION_KEY);
  },

  async registerPatient(payload: {
    name: string;
    email: string;
    password: string;
    age: number;
    contact?: string;
    condition: string;
    discharge_date: string;
    hospital_invite_code: string;
  }): Promise<AuthSession> {
    const response = await apiClient.post('/api/auth/register', payload);
    const data = response.data;
    const session: AuthSession = {
      token: data.access_token,
      role: data.role,
      name: data.name,
      userId: data.user_id,
      patientId: data.patient_id,
      patientCode: data.patient_code,
    };
    this.saveSession(session);
    return session;
  },

  async registerHospital(payload: {
    hospital_name: string;
    email: string;
    password: string;
  }): Promise<AuthSession> {
    const response = await apiClient.post('/api/auth/register/hospital', payload);
    const data = response.data;
    const session: AuthSession = {
      token: data.access_token,
      role: data.role,
      name: data.name,
      userId: data.user_id,
    };
    this.saveSession(session);
    return session;
  },

  async login(email: string, password: string): Promise<AuthSession> {
    const response = await apiClient.post('/api/auth/login', { email, password });
    const data = response.data;
    const session: AuthSession = {
      token: data.access_token,
      role: data.role,
      name: data.name,
      userId: data.user_id,
      patientId: data.patient_id,
      patientCode: data.patient_code,
    };
    this.saveSession(session);
    return session;
  },

  async getMe() {
    const response = await apiClient.get('/api/auth/me');
    return response.data;
  },

  async logout(): Promise<void> {
    try {
      await apiClient.post('/api/auth/logout');
    } catch {
      // Ignore network errors on logout
    } finally {
      this.clearSession();
    }
  },
};

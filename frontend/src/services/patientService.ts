import apiClient from './api';
import { Patient, PatientDetail, CheckIn, ReminderPreferences } from '../types';

export const patientService = {
  async getMyProfile(): Promise<Patient> {
    const response = await apiClient.get<Patient>('/api/patients/me');
    return response.data;
  },

  async getPatientDetails(patientId: number): Promise<PatientDetail> {
    const response = await apiClient.get<PatientDetail>(`/api/patients/${patientId}`);
    return response.data;
  },

  async getPatientCheckins(patientId: number): Promise<CheckIn[]> {
    const response = await apiClient.get<CheckIn[]>(`/api/patients/${patientId}/checkins`);
    return response.data;
  },

  async getReminderPreferences(): Promise<ReminderPreferences> {
    const response = await apiClient.get<ReminderPreferences>(
      '/api/reminders/preferences'
    );
    return response.data;
  },

  async updateReminderPreferences(
    preferences: Pick<ReminderPreferences, 'enabled' | 'reminder_time' | 'timezone'>
  ): Promise<ReminderPreferences> {
    const response = await apiClient.put<ReminderPreferences>(
      '/api/reminders/preferences',
      preferences
    );
    return response.data;
  },
};

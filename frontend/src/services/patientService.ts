import apiClient from './api';
import { Patient, PatientDetail, CheckIn } from '../types';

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
};

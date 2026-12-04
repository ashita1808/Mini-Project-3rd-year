import apiClient from './api';
import { HospitalDashboardData, HospitalProfile, Patient, ReviewFlag } from '../types';

export const hospitalService = {
  async getProfile(): Promise<HospitalProfile> {
    const response = await apiClient.get<HospitalProfile>('/api/hospital/profile');
    return response.data;
  },

  async getDashboard(): Promise<HospitalDashboardData> {
    const response = await apiClient.get<HospitalDashboardData>('/api/hospital/dashboard');
    return response.data;
  },

  async getPatients(search?: string, filterStatus?: string): Promise<Patient[]> {
    const params = new URLSearchParams();
    if (search) params.append('search', search);
    if (filterStatus) params.append('filter_status', filterStatus);

    const response = await apiClient.get<Patient[]>(`/api/hospital/patients?${params.toString()}`);
    return response.data;
  },

  async getFlags(statusFilter?: string, severity?: string): Promise<ReviewFlag[]> {
    const params = new URLSearchParams();
    if (statusFilter) params.append('status_filter', statusFilter);
    if (severity) params.append('severity', severity);

    const response = await apiClient.get<ReviewFlag[]>(`/api/hospital/flags?${params.toString()}`);
    return response.data;
  },

  async reviewFlag(flagId: number, reviewNote: string): Promise<ReviewFlag> {
    const response = await apiClient.patch<ReviewFlag>(`/api/hospital/flags/${flagId}`, {
      review_note: reviewNote,
      status: 'reviewed',
    });
    return response.data;
  },
};

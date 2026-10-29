import apiClient from './api';
import { CheckIn, CheckInInput } from '../types';

export const checkinService = {
  async submitCheckin(payload: CheckInInput): Promise<CheckIn> {
    const response = await apiClient.post<CheckIn>('/api/checkins', payload);
    return response.data;
  },

  async getMyCheckins(): Promise<CheckIn[]> {
    const response = await apiClient.get<CheckIn[]>('/api/checkins/me');
    return response.data;
  },

  async getCheckinById(checkinId: number): Promise<CheckIn> {
    const response = await apiClient.get<CheckIn>(`/api/checkins/${checkinId}`);
    return response.data;
  },
};

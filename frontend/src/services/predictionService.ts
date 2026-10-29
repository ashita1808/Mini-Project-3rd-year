import apiClient from './api';
import { ReadmissionPredictionResponse } from '../types';

export const predictionService = {
  async predictReadmission(features: {
    age: number;
    condition: string;
    days_post_discharge?: number;
    fever: boolean;
    increased_pain: boolean;
    wound_redness_or_discharge: boolean;
    unusual_weight_gain_or_swelling: boolean;
    medication_adherence: boolean;
  }): Promise<ReadmissionPredictionResponse> {
    const response = await apiClient.post<ReadmissionPredictionResponse>(
      '/api/predictions/readmission',
      features
    );
    return response.data;
  },
};

export type UserRole = 'patient' | 'hospital_staff';
export type FlagSeverity = 'low' | 'medium' | 'high';
export type FlagStatus = 'pending' | 'reviewed';

export interface AuthSession {
  token: string;
  role: UserRole;
  name: string;
  userId: number;
  patientId?: number;
  patientCode?: string;
}

export interface HospitalProfile {
  name: string;
  invite_code: string;
}

export interface User {
  id: number;
  email: string;
  role: UserRole;
  createdAt: string;
}

export interface ReviewFlag {
  id: number;
  patient_id: number;
  checkin_id: number;
  flag_type: string;
  severity: FlagSeverity;
  reason: string;
  status: FlagStatus;
  created_at: string;
  reviewed_at?: string;
  review_note?: string;
  reviewed_by?: string;
  patient_name?: string;
  patient_code?: string;
}

export interface CheckIn {
  id: number;
  patient_id: number;
  reported_mood: string;
  fever: boolean;
  increased_pain: boolean;
  wound_redness_or_discharge: boolean;
  unusual_weight_gain_or_swelling: boolean;
  medication_adherence: boolean;
  original_notes?: string | null;
  detected_language?: string;
  language_name?: string;
  additional_notes?: string;
  english_translation?: string | null;
  translation_status?: 'translated' | 'not_required' | 'failed';
  translation_error?: string | null;
  patient_name?: string;
  patient_code?: string;
  submitted_at: string;
  review_status: string;
  flags?: ReviewFlag[];
  urgent_advisory?: string;
}

export interface CheckInInput {
  reported_mood: string;
  fever: boolean;
  increased_pain: boolean;
  wound_redness_or_discharge: boolean;
  unusual_weight_gain_or_swelling: boolean;
  medication_adherence: boolean;
  patient_language: 'hindi' | 'marathi' | 'bengali' | 'tamil' | 'english';
  additional_notes?: string;
}

export interface Patient {
  id: number;
  patient_id: string;
  name: string;
  age: number;
  contact?: string;
  condition: string;
  discharge_date: string;
  created_at: string;
  user_id?: number;
  latest_checkin?: CheckIn;
  pending_flags_count: number;
}

export interface PatientDetail extends Patient {
  checkins: CheckIn[];
  flags: ReviewFlag[];
}

export interface ReminderPreferences {
  enabled: boolean;
  reminder_time: string;
  timezone: string;
  email: string;
  email_delivery_configured: boolean;
}

export interface HospitalDashboardData {
  total_patients: number;
  checkins_completed: number;
  pending_flags: number;
  high_priority_flags: number;
  recent_checkins: CheckIn[];
  recent_flags: ReviewFlag[];
  activity_chart: {
    labels: string[];
    datasets: Array<{
      label: string;
      data: number[];
      borderColor: string;
      backgroundColor: string;
      fill?: boolean;
    }>;
  };
}

export interface ReadmissionPredictionResponse {
  status: string;
  message: string;
  model_name: string;
  model_version?: string | null;
  risk_score?: number | null;
  risk_category?: string | null;
  confidence?: number | null;
  features_analyzed: Record<string, any>;
}

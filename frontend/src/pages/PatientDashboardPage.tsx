import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { patientService } from '../services/patientService';
import { checkinService } from '../services/checkinService';
import { Patient, CheckIn } from '../types';
import { LoadingSpinner } from '../components/LoadingSpinner';

export const PatientDashboardPage: React.FC = () => {
  const [patient, setPatient] = useState<Patient | null>(null);
  const [checkins, setCheckins] = useState<CheckIn[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    const fetchPatientData = async () => {
      setLoading(true);
      setErrorMessage('');
      try {
        const [profile, history] = await Promise.all([
          patientService.getMyProfile(),
          checkinService.getMyCheckins(),
        ]);
        setPatient(profile);
        setCheckins(history);
      } catch (err: any) {
        setErrorMessage(
          err.response?.data?.detail || 'Unable to load patient records from backend.'
        );
      } finally {
        setLoading(false);
      }
    };

    fetchPatientData();
  }, []);

  if (loading) {
    return <LoadingSpinner message="Retrieving your clinical profile and check-in history..." />;
  }

  if (errorMessage) {
    return (
      <div className="container py-4">
        <div className="alert alert-danger shadow-sm">
          <h5 className="alert-heading fw-bold">Error Loading Patient Data</h5>
          <p className="mb-0">{errorMessage}</p>
        </div>
      </div>
    );
  }

  const latestCheckin = checkins.length > 0 ? checkins[0] : null;
  const hasActiveHighFlags = latestCheckin?.flags?.some((f) => f.severity === 'high');

  return (
    <div className="container py-2">
      {/* High Alert Banner */}
      {hasActiveHighFlags && (
        <div className="alert alert-danger shadow-sm border-danger-subtle d-flex align-items-start gap-3 p-3 rounded-4 mb-4" role="alert">
          <i className="bi bi-exclamation-octagon-fill fs-2 text-danger flex-shrink-0"></i>
          <div>
            <h5 className="alert-heading fw-bold mb-1">Urgent Clinical Triage Notice</h5>
            <p className="mb-0 small">
              {latestCheckin?.urgent_advisory ||
                'Your latest check-in detected concerning symptoms. Your care team has been alerted for priority review. If you experience severe chest pain, sudden breathlessness, or high fever, contact your doctor or local emergency services immediately.'}
            </p>
          </div>
        </div>
      )}

      {/* Patient Header Card */}
      <div className="card shadow-sm border-0 rounded-4 p-4 bg-white mb-4">
        <div className="row align-items-center gy-3">
          <div className="col-md-8">
            <div className="d-flex align-items-center gap-2 mb-1">
              <span className="badge bg-primary-subtle text-primary fw-semibold px-2 py-1">
                {patient?.patient_id}
              </span>
              <span className="badge bg-secondary-subtle text-secondary">
                {patient?.condition}
              </span>
            </div>
            <h2 className="fw-bold text-dark mb-1">{patient?.name}</h2>
            <div className="d-flex flex-wrap gap-3 text-muted small mt-2">
              <span>
                <i className="bi bi-calendar3 me-1"></i> Discharged: <strong>{patient?.discharge_date}</strong>
              </span>
              <span>
                <i className="bi bi-person me-1"></i> Age: <strong>{patient?.age} yrs</strong>
              </span>
              {patient?.contact && (
                <span>
                  <i className="bi bi-telephone me-1"></i> Contact: <strong>{patient.contact}</strong>
                </span>
              )}
            </div>
          </div>
          <div className="col-md-4 text-md-end">
            <Link
              to="/patient/checkin"
              className="btn btn-primary btn-lg shadow-sm px-4 fw-semibold w-100 w-md-auto"
            >
              <i className="bi bi-plus-circle me-2"></i> Start Daily Check-in
            </Link>
          </div>
        </div>
      </div>

      {/* Status Overview Cards */}
      <div className="row g-3 mb-4">
        <div className="col-md-4">
          <div className="card shadow-sm border-0 rounded-4 p-3 bg-white h-100">
            <span className="text-muted small fw-semibold text-uppercase">Check-in Status</span>
            <div className="d-flex align-items-center gap-2 mt-2">
              {latestCheckin ? (
                <>
                  <span
                    className={`badge rounded-pill ${
                      latestCheckin.review_status === 'flagged'
                        ? 'bg-danger'
                        : latestCheckin.review_status === 'reviewed'
                        ? 'bg-info text-dark'
                        : 'bg-success'
                    } fs-6 px-3 py-2 text-capitalize`}
                  >
                    {latestCheckin.review_status}
                  </span>
                  <span className="text-muted small">
                    {new Date(latestCheckin.submitted_at).toLocaleDateString()}
                  </span>
                </>
              ) : (
                <span className="badge bg-warning text-dark fs-6 px-3 py-2">Pending First Check-in</span>
              )}
            </div>
          </div>
        </div>

        <div className="col-md-4">
          <div className="card shadow-sm border-0 rounded-4 p-3 bg-white h-100">
            <span className="text-muted small fw-semibold text-uppercase">Total Completed Check-ins</span>
            <h3 className="fw-bold text-primary mt-2 mb-0">{checkins.length}</h3>
            <small className="text-muted">Recorded post-discharge logs</small>
          </div>
        </div>

        <div className="col-md-4">
          <div className="card shadow-sm border-0 rounded-4 p-3 bg-white h-100">
            <span className="text-muted small fw-semibold text-uppercase">Clinical Review Status</span>
            <div className="mt-2">
              {patient?.pending_flags_count && patient.pending_flags_count > 0 ? (
                <span className="badge bg-warning-subtle text-warning-emphasis fs-6 px-3 py-2">
                  <i className="bi bi-clock-history me-1"></i> {patient.pending_flags_count} Nurse Review Flag(s) Active
                </span>
              ) : (
                <span className="badge bg-success-subtle text-success fs-6 px-3 py-2">
                  <i className="bi bi-check-circle me-1"></i> No Pending Concerns
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Check-in History Section */}
      <div className="card shadow-sm border-0 rounded-4 p-4 bg-white">
        <div className="d-flex justify-content-between align-items-center mb-3">
          <h5 className="fw-bold mb-0">Previous Check-in History</h5>
          <span className="badge bg-light text-dark border">{checkins.length} recorded</span>
        </div>

        {checkins.length === 0 ? (
          <div className="text-center py-5 text-muted">
            <i className="bi bi-clipboard2-pulse fs-1 text-primary opacity-50 d-block mb-3"></i>
            <h6>No check-ins recorded yet</h6>
            <p className="small mb-3">
              Help your hospital care team track your progress by submitting your first daily update.
            </p>
            <Link to="/patient/checkin" className="btn btn-outline-primary btn-sm">
              Submit Today's Check-in
            </Link>
          </div>
        ) : (
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead className="table-light small">
                <tr>
                  <th>Date & Time</th>
                  <th>Mood</th>
                  <th>Symptoms Reported</th>
                  <th>Meds Taken</th>
                  <th>Triage Status</th>
                </tr>
              </thead>
              <tbody>
                {checkins.map((item) => {
                  const symptoms = [];
                  if (item.fever) symptoms.push('Fever');
                  if (item.increased_pain) symptoms.push('Increased Pain');
                  if (item.wound_redness_or_discharge) symptoms.push('Wound Concern');
                  if (item.unusual_weight_gain_or_swelling) symptoms.push('Swelling/Weight Gain');

                  return (
                    <tr key={item.id}>
                      <td className="small text-nowrap">
                        <i className="bi bi-clock me-1 text-muted"></i>
                        {new Date(item.submitted_at).toLocaleString([], {
                          dateStyle: 'medium',
                          timeStyle: 'short',
                        })}
                      </td>
                      <td>
                        <span className="badge bg-light text-dark border text-capitalize">
                          {item.reported_mood}
                        </span>
                      </td>
                      <td>
                        {symptoms.length > 0 ? (
                          <div className="d-flex flex-wrap gap-1">
                            {symptoms.map((s, idx) => (
                              <span key={idx} className="badge bg-danger-subtle text-danger small">
                                {s}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <span className="text-muted small">No symptoms reported</span>
                        )}
                        {item.additional_notes && (
                          <div className="text-muted small fst-italic mt-1">"{item.additional_notes}"</div>
                        )}
                      </td>
                      <td>
                        {item.medication_adherence ? (
                          <span className="badge bg-success-subtle text-success">
                            <i className="bi bi-check-circle me-1"></i> Yes
                          </span>
                        ) : (
                          <span className="badge bg-danger-subtle text-danger">
                            <i className="bi bi-x-circle me-1"></i> Missed
                          </span>
                        )}
                      </td>
                      <td>
                        <span
                          className={`badge ${
                            item.review_status === 'flagged'
                              ? 'bg-danger'
                              : item.review_status === 'reviewed'
                              ? 'bg-info text-dark'
                              : 'bg-success'
                          } text-capitalize`}
                        >
                          {item.review_status}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

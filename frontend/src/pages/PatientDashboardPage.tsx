import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { patientService } from '../services/patientService';
import { checkinService } from '../services/checkinService';
import { Patient, CheckIn } from '../types';
import { LoadingSpinner } from '../components/LoadingSpinner';

export const PatientDashboardPage: React.FC = () => {
  const [patient, setPatient] = useState<Patient | null>(null);
  const [checkins, setCheckins] = useState<CheckIn[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [messageDraft, setMessageDraft] = useState('');
  const navigate = useNavigate();

  const continueWithMessage = (event: React.FormEvent) => {
    event.preventDefault();
    const message = messageDraft.trim();
    if (!message) return;
    navigate('/patient/checkin', { state: { entryMode: 'text', initialMessage: message } });
  };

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
    <div className="container dashboard-page">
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
      <section className="dashboard-surface patient-welcome mb-4">
        <div className="row align-items-center gy-3 patient-welcome-content">
          <div className="col-md-8">
            <div className="d-flex align-items-center gap-2 mb-1">
              <span className="badge bg-primary-subtle text-primary fw-semibold px-2 py-1">
                {patient?.patient_id}
              </span>
              <span className="badge bg-secondary-subtle text-secondary">
                {patient?.condition}
              </span>
            </div>
            <h1 className="fw-bold text-dark mb-1">Welcome back, {patient?.name}</h1>
            <p className="text-muted mb-2">We’re here to support you through every step of your recovery.</p>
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
              state={{ entryMode: 'text' }}
              className="btn btn-primary btn-lg px-4 fw-semibold w-100"
            >
              <i className="bi bi-clipboard2-heart me-2"></i> Start daily check-in
            </Link>
          </div>
        </div>
      </section>

      <section className="dashboard-surface recovery-assistant mb-4" aria-labelledby="recovery-checkin-title">
        <div className="d-flex align-items-start gap-3">
          <span className="patient-avatar bg-white text-primary"><i className="bi bi-chat-heart-fill" /></span>
          <div className="flex-grow-1">
            <span className="small fw-semibold text-white-50 text-uppercase">Your care team check-in</span>
            <h2 id="recovery-checkin-title" className="h5 fw-bold mt-1 mb-3">A quick update can make a difference.</h2>
            <div className="assistant-message">
              How are you feeling today? Share an update, note any symptoms, and let your care team know
              whether you were able to take your medication. You can type or speak your message.
            </div>
            <div className="assistant-controls">
              <Link to="/patient/checkin" state={{ entryMode: 'voice' }} className="btn btn-light btn-sm">
                <i className="bi bi-mic-fill me-1" /> Speak your update
              </Link>
            </div>
            <form className="assistant-composer" onSubmit={continueWithMessage}>
              <label className="visually-hidden" htmlFor="recovery-message">Write a recovery update</label>
              <input
                id="recovery-message"
                className="form-control"
                value={messageDraft}
                onChange={(event) => setMessageDraft(event.target.value)}
                placeholder="Write a message for your care team…"
                maxLength={1000}
              />
              <button type="submit" className="btn btn-light" disabled={!messageDraft.trim()} aria-label="Continue with your message">
                <i className="bi bi-arrow-up-right" />
              </button>
            </form>
            <small className="d-block mt-2 text-white-50">Your message will be included with today’s check-in for your care team.</small>
            <div className="assistant-disclaimer">
              <i className="bi bi-shield-check me-1" /> Your update is shared with your hospital care team. Not for emergencies.
            </div>
          </div>
        </div>
      </section>

      {/* Status Overview Cards */}
      <div className="row g-3 mb-4">
        <div className="col-sm-6 col-xl-3">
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

        <div className="col-sm-6 col-xl-3">
          <div className="card shadow-sm border-0 rounded-4 p-3 bg-white h-100">
            <span className="text-muted small fw-semibold text-uppercase">Total Completed Check-ins</span>
            <h3 className="fw-bold text-primary mt-2 mb-0">{checkins.length}</h3>
            <small className="text-muted">Recorded post-discharge logs</small>
          </div>
        </div>

        <div className="col-sm-6 col-xl-3">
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
        <div className="col-sm-6 col-xl-3">
          <div className="dashboard-metric h-100">
            <span className="text-muted small fw-semibold text-uppercase">Medication update</span>
            <div className="mt-2">
              {latestCheckin ? (
                <span className={`badge fs-6 px-3 py-2 ${latestCheckin.medication_adherence ? 'bg-success-subtle text-success' : 'bg-warning-subtle text-warning-emphasis'}`}>
                  <i className={`bi ${latestCheckin.medication_adherence ? 'bi-check-circle' : 'bi-clock-history'} me-1`} />
                  {latestCheckin.medication_adherence ? 'Taken as reported' : 'Missed dose reported'}
                </span>
              ) : (
                <span className="text-muted small">Share your first check-in to update your care team.</span>
              )}
            </div>
            <small className="text-muted">Based on your latest check-in</small>
          </div>
        </div>
      </div>

      {/* Check-in History Section */}
      <section className="dashboard-surface" aria-labelledby="checkin-history-title">
        <div className="d-flex justify-content-between align-items-center mb-3">
          <h2 id="checkin-history-title" className="dashboard-section-title">Your recovery history</h2>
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
            <table className="table table-hover align-middle mb-0 patient-history-table">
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
                        {item.original_notes && (
                          <div className="mt-2 border-start border-3 ps-2">
                            <div className="small">
                              <strong>Original ({item.language_name || item.detected_language}):</strong>{' '}
                              <span style={{ whiteSpace: 'pre-wrap' }}>{item.original_notes}</span>
                            </div>
                            {item.translation_status === 'translated' && item.english_translation && (
                              <div className="small mt-1">
                                <strong>Machine-generated English:</strong> {item.english_translation}
                              </div>
                            )}
                            {item.translation_status === 'failed' && (
                              <div className="small text-warning-emphasis mt-1">
                                Translation unavailable; original saved.
                              </div>
                            )}
                          </div>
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
      </section>
    </div>
  );
};

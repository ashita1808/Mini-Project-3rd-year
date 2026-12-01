import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { patientService } from '../services/patientService';
import { hospitalService } from '../services/hospitalService';
import { predictionService } from '../services/predictionService';
import { PatientDetail, ReviewFlag, ReadmissionPredictionResponse } from '../types';
import { LoadingSpinner } from '../components/LoadingSpinner';

export const PatientDetailsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [patient, setPatient] = useState<PatientDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');

  // Flag review
  const [activeFlag, setActiveFlag] = useState<ReviewFlag | null>(null);
  const [noteText, setNoteText] = useState('');
  const [reviewing, setReviewing] = useState(false);

  // ML Readmission Prediction Test State
  const [mlLoading, setMlLoading] = useState(false);
  const [mlResult, setMlResult] = useState<ReadmissionPredictionResponse | null>(null);

  const fetchPatient = async () => {
    if (!id) return;
    setLoading(true);
    setErrorMessage('');
    try {
      const data = await patientService.getPatientDetails(Number(id));
      setPatient(data);
    } catch (err: any) {
      setErrorMessage(
        err.response?.data?.detail || 'Failed to fetch patient chart from backend.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPatient();
  }, [id]);

  const handleReviewFlagSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeFlag) return;
    setReviewing(true);
    try {
      await hospitalService.reviewFlag(activeFlag.id, noteText);
      setActiveFlag(null);
      setNoteText('');
      await fetchPatient();
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to update flag in database.');
    } finally {
      setReviewing(false);
    }
  };

  const handleTestPrediction = async () => {
    if (!patient) return;
    setMlLoading(true);
    setMlResult(null);
    try {
      const latest = patient.checkins?.[0];
      const result = await predictionService.predictReadmission({
        age: patient.age,
        condition: patient.condition,
        days_post_discharge: 5,
        fever: latest?.fever ?? false,
        increased_pain: latest?.increased_pain ?? false,
        wound_redness_or_discharge: latest?.wound_redness_or_discharge ?? false,
        unusual_weight_gain_or_swelling: latest?.unusual_weight_gain_or_swelling ?? false,
        medication_adherence: latest?.medication_adherence ?? true,
      });
      setMlResult(result);
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Prediction endpoint error.');
    } finally {
      setMlLoading(false);
    }
  };

  if (loading) {
    return <LoadingSpinner message="Loading patient chart and clinical timeline..." />;
  }

  if (errorMessage || !patient) {
    return (
      <div className="container py-4">
        <div className="alert alert-danger shadow-sm">
          <h5 className="fw-bold mb-1">Unable to Load Patient Chart</h5>
          <p className="small mb-3">{errorMessage || 'Patient record not found.'}</p>
          <Link to="/hospital/dashboard" className="btn btn-outline-danger btn-sm">
            &larr; Back to Hospital Dashboard
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="container py-2">
      {/* Breadcrumb Navigation */}
      <div className="mb-3">
        <Link to="/hospital/dashboard" className="text-decoration-none small text-muted">
          <i className="bi bi-arrow-left me-1"></i> Back to Hospital Dashboard
        </Link>
      </div>

      {/* Patient Header */}
      <div className="card shadow-sm border-0 rounded-4 p-4 bg-white mb-4">
        <div className="row align-items-center gy-3">
          <div className="col-md-8">
            <div className="d-flex align-items-center gap-2 mb-2">
              <span className="badge bg-primary font-monospace px-2 py-1 fs-6">
                {patient.patient_id}
              </span>
              <span className="badge bg-info-subtle text-info-emphasis fs-6">
                {patient.condition}
              </span>
            </div>
            <h2 className="fw-bold text-dark mb-1">{patient.name}</h2>
            <div className="d-flex flex-wrap gap-4 text-muted small mt-2">
              <span>
                <i className="bi bi-calendar3 me-1"></i> Discharged: <strong>{patient.discharge_date}</strong>
              </span>
              <span>
                <i className="bi bi-person me-1"></i> Age: <strong>{patient.age} years</strong>
              </span>
              {patient.contact && (
                <span>
                  <i className="bi bi-telephone me-1"></i> Contact: <strong>{patient.contact}</strong>
                </span>
              )}
            </div>
          </div>
          <div className="col-md-4 text-md-end">
            <button
              className="btn btn-outline-primary btn-sm fw-semibold"
              onClick={handleTestPrediction}
              disabled={mlLoading}
            >
              {mlLoading ? (
                <>
                  <span className="spinner-border spinner-border-sm me-1"></span> Querying Model...
                </>
              ) : (
                <>
                  <i className="bi bi-cpu me-1"></i> Test ML Readmission Interface
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* ML Prediction Result Banner */}
      {mlResult && (
        <div className="card border-0 bg-light shadow-sm rounded-4 p-4 mb-4">
          <div className="d-flex justify-content-between align-items-start mb-2">
            <div className="d-flex align-items-center gap-2">
              <span className="badge bg-secondary text-uppercase font-monospace">
                Model Status: {mlResult.status}
              </span>
              <strong className="text-dark small">{mlResult.model_name}</strong>
            </div>
            <button className="btn-close btn-sm" onClick={() => setMlResult(null)}></button>
          </div>
          <p className="small text-muted mb-2">{mlResult.message}</p>
          <div className="bg-white p-3 rounded-3 border small">
            <strong className="d-block mb-1 text-dark">Clinical Features Analyzed:</strong>
            <code>{JSON.stringify(mlResult.features_analyzed, null, 2)}</code>
          </div>
        </div>
      )}

      {/* Clinical Review Flags Section */}
      <div className="card shadow-sm border-0 rounded-4 p-4 bg-white mb-4">
        <div className="d-flex justify-content-between align-items-center mb-3">
          <h5 className="fw-bold mb-0">Safety Review Flags ({patient.flags?.length ?? 0})</h5>
          <span className="text-muted small">Clinical triage alerts generated from daily check-ins</span>
        </div>

        {patient.flags?.length === 0 ? (
          <div className="alert alert-success py-2 small mb-0">
            <i className="bi bi-check-circle-fill me-1"></i> No safety flags raised for this patient.
          </div>
        ) : (
          <div className="d-flex flex-column gap-3">
            {patient.flags?.map((flag) => (
              <div
                key={flag.id}
                className={`p-3 rounded-3 border ${
                  flag.status === 'pending' ? 'border-warning bg-warning-subtle' : 'border-light bg-light'
                }`}
              >
                <div className="d-flex justify-content-between align-items-center mb-2">
                  <div className="d-flex align-items-center gap-2">
                    <span
                      className={`badge ${
                        flag.severity === 'high' ? 'bg-danger' : 'bg-warning text-dark'
                      } text-uppercase`}
                    >
                      {flag.severity} priority
                    </span>
                    <span className="font-monospace fw-bold small text-dark">{flag.flag_type}</span>
                  </div>
                  <span
                    className={`badge ${
                      flag.status === 'reviewed' ? 'bg-success' : 'bg-warning-subtle text-dark border'
                    } text-capitalize`}
                  >
                    {flag.status}
                  </span>
                </div>

                <p className="small mb-2 text-dark">{flag.reason}</p>

                {flag.status === 'reviewed' ? (
                  <div className="bg-white p-2 rounded border small text-muted">
                    <i className="bi bi-chat-left-text me-1 text-primary"></i>
                    <strong>Review Note:</strong> {flag.review_note}{' '}
                    <span className="d-block text-secondary mt-1">
                      Reviewed by {flag.reviewed_by} on{' '}
                      {flag.reviewed_at ? new Date(flag.reviewed_at).toLocaleString() : 'N/A'}
                    </span>
                  </div>
                ) : (
                  <div>
                    {activeFlag?.id === flag.id ? (
                      <form onSubmit={handleReviewFlagSubmit} className="mt-2 bg-white p-3 rounded border">
                        <label className="form-label small fw-semibold">
                          Record Review Note & Mark Resolved *
                        </label>
                        <textarea
                          className="form-control form-control-sm mb-2"
                          rows={2}
                          placeholder="e.g. Spoke with patient. Recommended follow-up in surgical OPD."
                          value={noteText}
                          onChange={(e) => setNoteText(e.target.value)}
                          required
                        ></textarea>
                        <div className="d-flex gap-2">
                          <button
                            type="submit"
                            className="btn btn-sm btn-primary fw-semibold"
                            disabled={reviewing}
                          >
                            {reviewing ? 'Saving Note...' : 'Save & Mark Reviewed'}
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-secondary"
                            onClick={() => setActiveFlag(null)}
                          >
                            Cancel
                          </button>
                        </div>
                      </form>
                    ) : (
                      <button
                        className="btn btn-sm btn-primary mt-1"
                        onClick={() => {
                          setActiveFlag(flag);
                          setNoteText('');
                        }}
                      >
                        <i className="bi bi-pencil-square me-1"></i> Document Review Note
                      </button>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Recovery Timeline & Check-in History */}
      <div className="card shadow-sm border-0 rounded-4 p-4 bg-white">
        <h5 className="fw-bold mb-3">Recovery Timeline & Daily Check-ins</h5>

        {patient.checkins?.length === 0 ? (
          <div className="text-center py-4 text-muted small">No check-in records logged yet.</div>
        ) : (
          <div className="timeline">
            {patient.checkins?.map((item, idx) => (
              <div key={item.id} className="border-start border-2 border-primary ps-3 pb-4 position-relative">
                <span
                  className="position-absolute top-0 start-0 translate-middle p-1 bg-primary border border-light rounded-circle"
                  style={{ width: '12px', height: '12px' }}
                ></span>
                <div className="d-flex justify-content-between align-items-center mb-1">
                  <span className="fw-bold small text-dark">
                    Check-in #{patient.checkins.length - idx} &bull;{' '}
                    {new Date(item.submitted_at).toLocaleString([], {
                      dateStyle: 'medium',
                      timeStyle: 'short',
                    })}
                  </span>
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
                </div>

                <div className="small text-muted mb-2">
                  Mood: <strong className="text-capitalize text-dark">{item.reported_mood}</strong> | Meds Taken:{' '}
                  <strong className={item.medication_adherence ? 'text-success' : 'text-danger'}>
                    {item.medication_adherence ? 'Yes' : 'Missed'}
                  </strong>
                </div>

                <div className="d-flex flex-wrap gap-2 mb-2">
                  {item.fever && <span className="badge bg-danger-subtle text-danger small">Fever Reported</span>}
                  {item.increased_pain && (
                    <span className="badge bg-danger-subtle text-danger small">Increased Pain</span>
                  )}
                  {item.wound_redness_or_discharge && (
                    <span className="badge bg-danger-subtle text-danger small">Wound Redness/Drainage</span>
                  )}
                  {item.unusual_weight_gain_or_swelling && (
                    <span className="badge bg-danger-subtle text-danger small">Swelling/Weight Gain</span>
                  )}
                  {!item.fever &&
                    !item.increased_pain &&
                    !item.wound_redness_or_discharge &&
                    !item.unusual_weight_gain_or_swelling && (
                      <span className="badge bg-success-subtle text-success small">No Concerning Symptoms</span>
                    )}
                </div>

                {item.original_notes && (
                  <div className="small bg-light p-2 rounded">
                    <div>
                      <strong>Original ({item.language_name || item.detected_language}):</strong>
                      <p className="mb-1 mt-1" style={{ whiteSpace: 'pre-wrap' }}>{item.original_notes}</p>
                    </div>
                    {item.translation_status === 'translated' && item.english_translation && (
                      <div>
                        <strong>Machine-generated English translation:</strong>
                        <p className="mb-1 mt-1">{item.english_translation}</p>
                        <span className="text-muted">
                          Clinical staff should verify this translation before clinical decisions.
                        </span>
                      </div>
                    )}
                    {item.translation_status === 'failed' && (
                      <span className="text-warning-emphasis">
                        Translation unavailable; original message was retained.
                      </span>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

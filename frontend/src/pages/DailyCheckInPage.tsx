import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { checkinService } from '../services/checkinService';
import { CheckIn } from '../types';

export const DailyCheckInPage: React.FC = () => {
  const [reportedMood, setReportedMood] = useState('good');
  const [fever, setFever] = useState(false);
  const [increasedPain, setIncreasedPain] = useState(false);
  const [woundChoice, setWoundChoice] = useState<'yes' | 'no' | 'na'>('no');
  const [weightGainSwelling, setWeightGainSwelling] = useState(false);
  const [medicationAdherence, setMedicationAdherence] = useState(true);
  const [additionalNotes, setAdditionalNotes] = useState('');

  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [submittedCheckin, setSubmittedCheckin] = useState<CheckIn | null>(null);

  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setLoading(true);

    try {
      const response = await checkinService.submitCheckin({
        reported_mood: reportedMood,
        fever,
        increased_pain: increasedPain,
        wound_redness_or_discharge: woundChoice === 'yes',
        unusual_weight_gain_or_swelling: weightGainSwelling,
        medication_adherence: medicationAdherence,
        additional_notes: additionalNotes.trim() || undefined,
      });
      setSubmittedCheckin(response);
    } catch (err: any) {
      setErrorMessage(
        err.response?.data?.detail || 'Unable to submit check-in to server. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  // Confirmation View when successfully saved
  if (submittedCheckin) {
    const hasFlags = submittedCheckin.flags && submittedCheckin.flags.length > 0;
    const isCritical = submittedCheckin.flags?.some((f) => f.severity === 'high');

    return (
      <div className="container py-5">
        <div className="row justify-content-center">
          <div className="col-md-8 col-lg-6">
            <div className="card shadow-sm border-0 rounded-4 p-4 text-center bg-white">
              <div
                className={`rounded-circle p-3 d-inline-flex mx-auto mb-3 ${
                  isCritical
                    ? 'bg-danger-subtle text-danger'
                    : hasFlags
                    ? 'bg-warning-subtle text-warning-emphasis'
                    : 'bg-success-subtle text-success'
                }`}
              >
                <i
                  className={`bi ${
                    isCritical
                      ? 'bi-exclamation-triangle-fill'
                      : hasFlags
                      ? 'bi-bell-fill'
                      : 'bi-check-circle-fill'
                  } fs-1`}
                ></i>
              </div>

              <h3 className="fw-bold mb-2">Check-in Successfully Saved</h3>
              <p className="text-muted small mb-4">
                Your daily health update has been recorded in the CareBridge database.
              </p>

              {/* Triage Advisory Notice */}
              <div
                className={`alert ${
                  isCritical ? 'alert-danger' : hasFlags ? 'alert-warning' : 'alert-success'
                } text-start p-3 rounded-3 mb-4`}
              >
                <div className="fw-bold mb-1">
                  <i className="bi bi-info-circle-fill me-1"></i> Care Team Advisory:
                </div>
                <div className="small">{submittedCheckin.urgent_advisory}</div>
              </div>

              {/* Raised Flags breakdown if any */}
              {hasFlags && (
                <div className="text-start bg-light p-3 rounded-3 mb-4">
                  <span className="small fw-semibold text-muted text-uppercase d-block mb-2">
                    Flags Generated for Staff Review ({submittedCheckin.flags?.length}):
                  </span>
                  <ul className="list-unstyled mb-0 d-flex flex-column gap-2">
                    {submittedCheckin.flags?.map((flag) => (
                      <li key={flag.id} className="small d-flex align-items-start gap-2">
                        <span
                          className={`badge ${
                            flag.severity === 'high' ? 'bg-danger' : 'bg-warning text-dark'
                          } text-uppercase flex-shrink-0 mt-1`}
                        >
                          {flag.severity}
                        </span>
                        <span>{flag.reason}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="d-flex gap-2">
                <Link to="/patient/dashboard" className="btn btn-primary w-100 py-2 fw-semibold">
                  Return to Patient Dashboard
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container py-4">
      <div className="row justify-content-center">
        <div className="col-md-9 col-lg-7">
          <div className="card shadow-sm border-0 rounded-4 p-4 bg-white">
            <div className="mb-4">
              <span className="badge bg-primary-subtle text-primary mb-2">
                <i className="bi bi-clipboard2-pulse"></i> Daily Recovery Check
              </span>
              <h3 className="fw-bold mb-1">How Are You Feeling Today?</h3>
              <p className="text-muted small">
                Answer these simple questions to help your surgical care team monitor your healing.
              </p>
            </div>

            {errorMessage && (
              <div className="alert alert-danger py-2 d-flex align-items-center gap-2 mb-4" role="alert">
                <i className="bi bi-exclamation-triangle-fill"></i>
                <div className="small">{errorMessage}</div>
              </div>
            )}

            <form onSubmit={handleSubmit}>
              {/* Question 1: Mood */}
              <div className="card border-0 bg-light p-3 rounded-3 mb-3">
                <label className="form-label fw-semibold small mb-2">
                  1. How would you describe your overall energy and feeling today?
                </label>
                <div className="d-flex flex-wrap gap-2">
                  {[
                    { value: 'great', label: 'Great 😄', color: 'success' },
                    { value: 'good', label: 'Good 🙂', color: 'primary' },
                    { value: 'fair', label: 'Fair 😐', color: 'warning' },
                    { value: 'poor', label: 'Poor 😞', color: 'danger' },
                  ].map((item) => (
                    <button
                      key={item.value}
                      type="button"
                      className={`btn btn-sm ${
                        reportedMood === item.value ? `btn-${item.color}` : 'btn-outline-secondary bg-white'
                      }`}
                      onClick={() => setReportedMood(item.value)}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Question 2: Fever */}
              <div className="card border-0 bg-light p-3 rounded-3 mb-3">
                <div className="d-flex justify-content-between align-items-center">
                  <div>
                    <label className="form-label fw-semibold small mb-0">
                      2. Are you experiencing fever or chills?
                    </label>
                    <div className="text-muted small">Temperature ≥ 100.4°F (38°C)</div>
                  </div>
                  <div className="btn-group btn-group-sm" role="group">
                    <button
                      type="button"
                      className={`btn ${fever ? 'btn-danger' : 'btn-outline-secondary bg-white'}`}
                      onClick={() => setFever(true)}
                    >
                      Yes
                    </button>
                    <button
                      type="button"
                      className={`btn ${!fever ? 'btn-success' : 'btn-outline-secondary bg-white'}`}
                      onClick={() => setFever(false)}
                    >
                      No
                    </button>
                  </div>
                </div>
              </div>

              {/* Question 3: Increased Pain */}
              <div className="card border-0 bg-light p-3 rounded-3 mb-3">
                <div className="d-flex justify-content-between align-items-center">
                  <div>
                    <label className="form-label fw-semibold small mb-0">
                      3. Are you experiencing increased or worsening pain?
                    </label>
                    <div className="text-muted small">Noticeably higher than your baseline discharge pain</div>
                  </div>
                  <div className="btn-group btn-group-sm" role="group">
                    <button
                      type="button"
                      className={`btn ${increasedPain ? 'btn-danger' : 'btn-outline-secondary bg-white'}`}
                      onClick={() => setIncreasedPain(true)}
                    >
                      Yes
                    </button>
                    <button
                      type="button"
                      className={`btn ${!increasedPain ? 'btn-success' : 'btn-outline-secondary bg-white'}`}
                      onClick={() => setIncreasedPain(false)}
                    >
                      No
                    </button>
                  </div>
                </div>
              </div>

              {/* Question 4: Wound Concern */}
              <div className="card border-0 bg-light p-3 rounded-3 mb-3">
                <div className="d-flex flex-wrap justify-content-between align-items-center gap-2">
                  <div>
                    <label className="form-label fw-semibold small mb-0">
                      4. Have you noticed wound redness, warmth, or discharge?
                    </label>
                    <div className="text-muted small">At or around your surgical incision site</div>
                  </div>
                  <div className="btn-group btn-group-sm" role="group">
                    <button
                      type="button"
                      className={`btn ${woundChoice === 'yes' ? 'btn-danger' : 'btn-outline-secondary bg-white'}`}
                      onClick={() => setWoundChoice('yes')}
                    >
                      Yes
                    </button>
                    <button
                      type="button"
                      className={`btn ${woundChoice === 'no' ? 'btn-success' : 'btn-outline-secondary bg-white'}`}
                      onClick={() => setWoundChoice('no')}
                    >
                      No
                    </button>
                    <button
                      type="button"
                      className={`btn ${woundChoice === 'na' ? 'btn-secondary' : 'btn-outline-secondary bg-white'}`}
                      onClick={() => setWoundChoice('na')}
                    >
                      N/A
                    </button>
                  </div>
                </div>
              </div>

              {/* Question 5: Weight Gain / Swelling */}
              <div className="card border-0 bg-light p-3 rounded-3 mb-3">
                <div className="d-flex justify-content-between align-items-center">
                  <div>
                    <label className="form-label fw-semibold small mb-0">
                      5. Have you experienced unusual weight gain or swelling?
                    </label>
                    <div className="text-muted small">E.g., swollen ankles, feet, or rapid weight jump</div>
                  </div>
                  <div className="btn-group btn-group-sm" role="group">
                    <button
                      type="button"
                      className={`btn ${weightGainSwelling ? 'btn-danger' : 'btn-outline-secondary bg-white'}`}
                      onClick={() => setWeightGainSwelling(true)}
                    >
                      Yes
                    </button>
                    <button
                      type="button"
                      className={`btn ${!weightGainSwelling ? 'btn-success' : 'btn-outline-secondary bg-white'}`}
                      onClick={() => setWeightGainSwelling(false)}
                    >
                      No
                    </button>
                  </div>
                </div>
              </div>

              {/* Question 6: Medication Adherence */}
              <div className="card border-0 bg-light p-3 rounded-3 mb-3">
                <div className="d-flex justify-content-between align-items-center">
                  <div>
                    <label className="form-label fw-semibold small mb-0">
                      6. Have you followed your prescribed medication schedule today?
                    </label>
                    <div className="text-muted small">Taking all scheduled discharge medications</div>
                  </div>
                  <div className="btn-group btn-group-sm" role="group">
                    <button
                      type="button"
                      className={`btn ${medicationAdherence ? 'btn-success' : 'btn-outline-secondary bg-white'}`}
                      onClick={() => setMedicationAdherence(true)}
                    >
                      Yes
                    </button>
                    <button
                      type="button"
                      className={`btn ${!medicationAdherence ? 'btn-warning text-dark' : 'btn-outline-secondary bg-white'}`}
                      onClick={() => setMedicationAdherence(false)}
                    >
                      Missed
                    </button>
                  </div>
                </div>
              </div>

              {/* Question 7: Additional Notes */}
              <div className="mb-4">
                <label className="form-label fw-semibold small">
                  7. Is there anything else you want your care team to know? (Optional)
                </label>
                <textarea
                  className="form-control"
                  rows={3}
                  placeholder="Describe how your mobility, appetite, or general comfort feels today..."
                  value={additionalNotes}
                  onChange={(e) => setAdditionalNotes(e.target.value)}
                  maxLength={1000}
                ></textarea>
              </div>

              {/* Safety Disclaimer */}
              <div className="alert alert-secondary py-2 small mb-4">
                <i className="bi bi-shield-exclamation me-1 text-danger"></i>
                <strong>Notice:</strong> This app does not change medication doses or replace emergency medical advice.
                If you have an urgent medical emergency, call emergency services immediately.
              </div>

              <div className="d-flex gap-2">
                <button
                  type="submit"
                  className="btn btn-primary py-2 fw-semibold flex-grow-1 shadow-sm"
                  disabled={loading}
                >
                  {loading ? (
                    <>
                      <span className="spinner-border spinner-border-sm me-2" role="status"></span>
                      Saving & Evaluating Symptoms...
                    </>
                  ) : (
                    'Submit Health Check-in'
                  )}
                </button>
                <button
                  type="button"
                  className="btn btn-outline-secondary"
                  onClick={() => navigate('/patient/dashboard')}
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

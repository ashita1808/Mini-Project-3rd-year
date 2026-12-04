import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from 'chart.js';
import { Line } from 'react-chartjs-2';
import { hospitalService } from '../services/hospitalService';
import { HospitalDashboardData, HospitalProfile, Patient, ReviewFlag } from '../types';
import { MetricCard } from '../components/MetricCard';
import { LoadingSpinner } from '../components/LoadingSpinner';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

export const HospitalDashboardPage: React.FC = () => {
  const [dashboard, setDashboard] = useState<HospitalDashboardData | null>(null);
  const [profile, setProfile] = useState<HospitalProfile | null>(null);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');

  // Filters & Search
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');

  // Review Flag Modal State
  const [selectedFlag, setSelectedFlag] = useState<ReviewFlag | null>(null);
  const [reviewNote, setReviewNote] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewSuccessMsg, setReviewSuccessMsg] = useState('');

  const loadData = async () => {
    setLoading(true);
    setErrorMessage('');
    try {
      const [dash, patientList, hospitalProfile] = await Promise.all([
        hospitalService.getDashboard(),
        hospitalService.getPatients(searchTerm, filterStatus),
        hospitalService.getProfile(),
      ]);
      setDashboard(dash);
      setPatients(patientList);
      setProfile(hospitalProfile);
    } catch (err: any) {
      setErrorMessage(
        err.response?.data?.detail || 'Failed to fetch hospital dashboard metrics from backend.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [filterStatus]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loadData();
  };

  const handleOpenReviewModal = (flag: ReviewFlag) => {
    setSelectedFlag(flag);
    setReviewNote('');
    setReviewSuccessMsg('');
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFlag) return;
    setSubmittingReview(true);
    try {
      await hospitalService.reviewFlag(selectedFlag.id, reviewNote);
      setReviewSuccessMsg('Review note recorded and flag marked as reviewed.');
      setTimeout(() => {
        setSelectedFlag(null);
        setReviewSuccessMsg('');
        loadData();
      }, 1000);
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Error saving review note.');
    } finally {
      setSubmittingReview(false);
    }
  };

  if (loading && !dashboard) {
    return <LoadingSpinner message="Calculating clinical metrics from live records..." />;
  }

  return (
    <div className="hospital-workspace">
      <aside className="hospital-sidebar" aria-label="Hospital dashboard sections">
        <div className="hospital-sidebar-label">Workspace</div>
        <a href="#overview"><i className="bi bi-grid-1x2" /> Overview</a>
        <a href="#activity"><i className="bi bi-activity" /> Recovery trends</a>
        <a href="#messages"><i className="bi bi-chat-left-text" /> Patient messages</a>
        <a href="#alerts"><i className="bi bi-bell" /> Alerts & flags</a>
        <a href="#patients"><i className="bi bi-people" /> Patient directory</a>
      </aside>
      <main className="hospital-main">
        <div className="container py-2">
      {errorMessage && (
        <div className="alert alert-danger shadow-sm mb-4">
          <h6 className="alert-heading fw-bold mb-1">Server Communication Error</h6>
          <p className="mb-0 small">{errorMessage}</p>
        </div>
      )}

      {/* Header */}
      <div id="overview" className="d-flex justify-content-between align-items-center mb-4 hospital-section">
        <div>
          <span className="eyebrow">Care team workspace</span>
          <h1 className="fw-bold mb-1 mt-2">Recovery overview</h1>
          <p className="text-muted small mb-0">
            A live view of enrolled patients, check-ins, and follow-up priorities.
          </p>
          {profile && (
            <div className="alert alert-info py-2 px-3 mt-3 mb-0 small">
              <strong>{profile.name}</strong>
              <span className="mx-2">|</span>
              Patient invite code: <code className="fw-bold">{profile.invite_code}</code>
              <span className="ms-2">Share this code with patients when they register.</span>
            </div>
          )}
        </div>
      </div>

      {/* Top Real Metrics */}
      <div className="row g-3 mb-4">
        <div className="col-sm-6 col-lg-3">
          <MetricCard
            title="Patients Monitored"
            value={dashboard?.total_patients ?? 0}
            subtitle="Enrolled in remote monitoring"
            icon="bi-people-fill"
            variant="primary"
          />
        </div>
        <div className="col-sm-6 col-lg-3">
          <MetricCard
            title="Check-ins Completed"
            value={dashboard?.checkins_completed ?? 0}
            subtitle="Recorded in database"
            icon="bi-clipboard2-check-fill"
            variant="info"
          />
        </div>
        <div className="col-sm-6 col-lg-3">
          <MetricCard
            title="Pending Review Flags"
            value={dashboard?.pending_flags ?? 0}
            subtitle="Require nurse review"
            icon="bi-flag-fill"
            variant="warning"
          />
        </div>
        <div className="col-sm-6 col-lg-3">
          <MetricCard
            title="High Priority Alerts"
            value={dashboard?.high_priority_flags ?? 0}
            subtitle="Infection / fluid retention risk"
            icon="bi-exclamation-triangle-fill"
            variant="danger"
          />
        </div>
      </div>

      {/* Chart.js 7-Day Activity Section */}
      {dashboard?.activity_chart && dashboard.activity_chart.labels?.length > 0 && (
        <section id="activity" className="hospital-section">
          <div className="d-flex justify-content-between align-items-center mb-3">
            <div>
              <h5 className="fw-bold mb-0">Post-Discharge Activity & Flag Trends (Past 7 Days)</h5>
              <small className="text-muted">Aggregated check-in submissions and rule-triggered triage flags</small>
            </div>
          </div>
          <div style={{ height: '260px' }}>
            <Line
              data={dashboard.activity_chart as any}
              options={{
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                  legend: { position: 'top' },
                  tooltip: { mode: 'index', intersect: false },
                },
                scales: {
                  y: {
                    beginAtZero: true,
                    ticks: { precision: 0 },
                  },
                },
              }}
            />
          </div>
        </section>
      )}

      <section id="messages" className="hospital-section">
        <div className="mb-3">
          <h5 className="fw-bold mb-0">Recent Patient Messages</h5>
          <small className="text-muted">
            Compare the submitted message with its English translation. Verify machine translations before clinical decisions.
          </small>
        </div>
        {!dashboard?.recent_checkins?.length ? (
          <div className="text-center py-4 text-muted small">No patient messages recorded yet.</div>
        ) : (
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead className="table-light small">
                <tr>
                  <th>Patient</th>
                  <th>Submitted</th>
                  <th>Original message & language</th>
                  <th>English translation</th>
                </tr>
              </thead>
              <tbody>
                {dashboard.recent_checkins.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <strong>{item.patient_name || 'Patient'}</strong>
                      <span className="text-muted small d-block">{item.patient_code || `ID ${item.patient_id}`}</span>
                    </td>
                    <td className="small text-nowrap">
                      {new Date(item.submitted_at).toLocaleString([], {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                      })}
                    </td>
                    <td className="message-cell">
                      {item.original_notes ? (
                        <>
                          <span className="badge bg-light text-dark border mb-1">
                            {item.language_name || item.detected_language}
                          </span>
                          <div style={{ whiteSpace: 'pre-wrap' }}>{item.original_notes}</div>
                        </>
                      ) : (
                        <span className="text-muted small">No message provided</span>
                      )}
                    </td>
                    <td className="message-cell">
                      {item.translation_status === 'translated' && item.english_translation ? (
                        <>
                          <span className="badge bg-info-subtle text-info-emphasis mb-1">
                            Machine-generated translation
                          </span>
                          <div>{item.english_translation}</div>
                          <small className="text-muted">
                            Clinical staff must verify before making clinical decisions.
                          </small>
                        </>
                      ) : item.translation_status === 'failed' ? (
                        <span className="text-warning-emphasis small">
                          Translation {item.translation_error ? `failed: ${item.translation_error}` : 'failed'}; original retained.
                        </span>
                      ) : (
                        <span className="text-muted small">Not required or unavailable for this record.</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Pending Triage Flags Table */}
      <section id="alerts" className="hospital-section">
        <div className="d-flex justify-content-between align-items-center mb-3">
          <div>
            <h5 className="fw-bold mb-0">Active Symptom Review Flags</h5>
            <small className="text-muted">Generated by clinical safety heuristics</small>
          </div>
          <span className="badge bg-danger-subtle text-danger">
            {dashboard?.recent_flags?.filter((f) => f.status === 'pending').length} Action Required
          </span>
        </div>

        {dashboard?.recent_flags?.length === 0 ? (
          <div className="text-center py-4 text-muted small">No symptom flags recorded yet.</div>
        ) : (
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead className="table-light small">
                <tr>
                  <th>Patient</th>
                  <th>Flag Type</th>
                  <th>Severity</th>
                  <th>Clinical Reason</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {dashboard?.recent_flags?.map((flag) => (
                  <tr key={flag.id}>
                    <td>
                      <strong>{flag.patient_name}</strong>
                      <span className="text-muted small d-block">{flag.patient_code}</span>
                    </td>
                    <td>
                      <span className="badge bg-light text-dark border font-monospace small">
                        {flag.flag_type}
                      </span>
                    </td>
                    <td>
                      <span
                        className={`badge ${
                          flag.severity === 'high'
                            ? 'bg-danger'
                            : flag.severity === 'medium'
                            ? 'bg-warning text-dark'
                            : 'bg-secondary'
                        } text-uppercase`}
                      >
                        {flag.severity}
                      </span>
                    </td>
                    <td className="small" style={{ maxWidth: '300px' }}>
                      {flag.reason}
                    </td>
                    <td>
                      <span
                        className={`badge ${
                          flag.status === 'reviewed' ? 'bg-success-subtle text-success' : 'bg-warning-subtle text-warning-emphasis'
                        } text-capitalize`}
                      >
                        {flag.status}
                      </span>
                      {flag.reviewed_by && (
                        <div className="text-muted small">by {flag.reviewed_by}</div>
                      )}
                    </td>
                    <td>
                      {flag.status === 'pending' ? (
                        <button
                          className="btn btn-sm btn-outline-primary fw-semibold text-nowrap"
                          onClick={() => handleOpenReviewModal(flag)}
                        >
                          <i className="bi bi-clipboard-check me-1"></i> Review
                        </button>
                      ) : (
                        <span className="text-muted small fst-italic">Reviewed</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Patient Directory with Search and Filter */}
      <section id="patients" className="hospital-section">
        <div className="row gy-3 align-items-center mb-3">
          <div className="col-md-6">
            <h5 className="fw-bold mb-0">Enrolled Post-Discharge Patients</h5>
            <small className="text-muted">Search by patient name, condition, or discharge code</small>
          </div>
          <div className="col-md-6">
            <form onSubmit={handleSearchSubmit} className="d-flex gap-2">
              <input
                type="text"
                className="form-control form-control-sm"
                placeholder="Search patient, ID, or condition..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
              <select
                className="form-select form-select-sm"
                style={{ width: '160px' }}
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
              >
                <option value="all">All Patients</option>
                <option value="flagged">Pending Flags</option>
              </select>
              <button type="submit" className="btn btn-sm btn-primary">
                Search
              </button>
            </form>
          </div>
        </div>

        {patients.length === 0 ? (
          <div className="text-center py-4 text-muted small">No matching patient records found.</div>
        ) : (
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead className="table-light small">
                <tr>
                  <th>Code</th>
                  <th>Patient Name</th>
                  <th>Age</th>
                  <th>Condition</th>
                  <th>Discharge Date</th>
                  <th>Flags</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {patients.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <span className="badge bg-light text-dark border font-monospace">
                        {p.patient_id}
                      </span>
                    </td>
                    <td>
                      <strong>{p.name}</strong>
                    </td>
                    <td>{p.age} yrs</td>
                    <td>
                      <span className="badge bg-secondary-subtle text-secondary small">
                        {p.condition}
                      </span>
                    </td>
                    <td className="small">{p.discharge_date}</td>
                    <td>
                      {p.pending_flags_count > 0 ? (
                        <span className="risk-pill high"><i className="bi bi-exclamation-circle" /> {p.pending_flags_count} pending</span>
                      ) : (
                        <span className="risk-pill clear"><i className="bi bi-check-circle" /> Clear</span>
                      )}
                    </td>
                    <td>
                      <Link
                        to={`/hospital/patient/${p.id}`}
                        className="btn btn-sm btn-outline-dark fw-semibold"
                      >
                        <i className="bi bi-eye me-1"></i> View Chart
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
        </div>
      </main>

      {/* Review Flag Modal Dialog */}
      {selectedFlag && (
        <div className="modal show d-block" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content border-0 rounded-4 shadow">
              <div className="modal-header bg-light">
                <h5 className="modal-title fw-bold">
                  <i className="bi bi-clipboard2-check text-primary me-2"></i>
                  Clinical Flag Review: {selectedFlag.patient_name}
                </h5>
                <button
                  type="button"
                  className="btn-close"
                  onClick={() => setSelectedFlag(null)}
                ></button>
              </div>
              <form onSubmit={handleSubmitReview}>
                <div className="modal-body">
                  {reviewSuccessMsg && (
                    <div className="alert alert-success py-2 small mb-3">
                      <i className="bi bi-check-circle-fill me-1"></i> {reviewSuccessMsg}
                    </div>
                  )}

                  <div className="mb-3">
                    <span className="small text-muted fw-semibold d-block">Flag Reason:</span>
                    <p className="small text-dark mb-0 bg-light p-2 rounded">
                      {selectedFlag.reason}
                    </p>
                  </div>

                  <div className="mb-3">
                    <label className="form-label small fw-semibold">
                      Review Note & Clinical Action *
                    </label>
                    <textarea
                      className="form-control"
                      rows={3}
                      placeholder="e.g. Contacted patient via phone. Incision photo reviewed; nurse scheduled home visit tomorrow."
                      value={reviewNote}
                      onChange={(e) => setReviewNote(e.target.value)}
                      required
                    ></textarea>
                    <small className="text-muted d-block mt-1">
                      Note: This action records workflow triage documentation and will be persisted in SQLite.
                    </small>
                  </div>
                </div>
                <div className="modal-footer">
                  <button
                    type="button"
                    className="btn btn-outline-secondary btn-sm"
                    onClick={() => setSelectedFlag(null)}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="btn btn-primary btn-sm fw-semibold"
                    disabled={submittingReview}
                  >
                    {submittingReview ? 'Saving to Database...' : 'Save Review Note & Mark Reviewed'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

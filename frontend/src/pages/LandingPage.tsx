import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

export const LandingPage: React.FC = () => {
  const { isAuthenticated, isPatient, isHospitalStaff } = useAuth();

  return (
    <div className="container hero-shell py-3">
      <div className="row align-items-center gy-4 mb-5 pb-3">
        <div className="col-lg-7">
          <div className="hero-chip mb-3">
            <i className="bi bi-robot"></i> AI-Powered Post-Discharge Surveillance
          </div>
          <h1 className="display-4 fw-bold text-dark lh-sm mb-3 tracking-tight">
            Bridging hospital care to home recovery with <span className="text-primary">CareBridge AI</span>
          </h1>
          <p className="lead text-secondary mb-4">
            A modern remote-monitoring platform that tracks symptoms, flags clinical risk early,
            and supports care teams in preventing avoidable 30-day readmissions.
          </p>

          <div className="d-flex flex-wrap gap-3 mb-4">
            {isAuthenticated ? (
              <Link
                to={isHospitalStaff ? '/hospital/dashboard' : '/patient/dashboard'}
                className="btn btn-primary btn-lg shadow-sm px-4 fw-semibold"
              >
                Go to Your Dashboard <i className="bi bi-arrow-right ms-2"></i>
              </Link>
            ) : (
              <>
                <Link to="/login/patient" className="btn btn-primary btn-lg shadow-sm px-4 fw-semibold">
                  <i className="bi bi-person-heart me-2"></i> Patient Portal
                </Link>
                <Link to="/login/hospital" className="btn btn-outline-primary btn-lg px-4 fw-semibold">
                  <i className="bi bi-hospital me-2"></i> Hospital Staff Portal
                </Link>
              </>
            )}
          </div>

          <div className="row g-3">
            <div className="col-sm-4">
              <div className="hero-stat">
                <span className="icon bg-primary-subtle text-primary"><i className="bi bi-clipboard2-pulse"></i></span>
                <div>
                  <div className="fw-bold">Daily check-ins</div>
                  <small className="text-muted">Simple & fast</small>
                </div>
              </div>
            </div>
            <div className="col-sm-4">
              <div className="hero-stat">
                <span className="icon bg-danger-subtle text-danger"><i className="bi bi-shield-alert"></i></span>
                <div>
                  <div className="fw-bold">Smart flags</div>
                  <small className="text-muted">Early escalation</small>
                </div>
              </div>
            </div>
            <div className="col-sm-4">
              <div className="hero-stat">
                <span className="icon bg-success-subtle text-success"><i className="bi bi-graph-up-arrow"></i></span>
                <div>
                  <div className="fw-bold">Recovery tracking</div>
                  <small className="text-muted">Actionable trends</small>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="col-lg-5">
          <div className="hero-panel p-4 p-xl-5 position-relative overflow-hidden">
            <div className="position-absolute top-0 end-0 bg-primary-subtle p-3 rounded-bottom-start-4 text-primary fs-3">
              <i className="bi bi-activity"></i>
            </div>
            <h5 className="fw-bold mb-3">Continuous post-discharge care</h5>
            <ul className="list-unstyled d-flex flex-column gap-3 mb-0">
              <li className="d-flex gap-3 align-items-start">
                <span className="badge bg-success-subtle text-success p-2 rounded-circle fs-6">
                  <i className="bi bi-check-lg"></i>
                </span>
                <div>
                  <strong className="d-block text-dark">Daily symptom check-ins</strong>
                  <span className="text-muted small">
                    Patients report mood, incision changes, pain levels, and medication adherence.
                  </span>
                </div>
              </li>
              <li className="d-flex gap-3 align-items-start">
                <span className="badge bg-danger-subtle text-danger p-2 rounded-circle fs-6">
                  <i className="bi bi-shield-alert"></i>
                </span>
                <div>
                  <strong className="d-block text-dark">Clinical triage automation</strong>
                  <span className="text-muted small">
                    Fever, swelling, and wound concerns trigger escalation for time-sensitive review.
                  </span>
                </div>
              </li>
              <li className="d-flex gap-3 align-items-start">
                <span className="badge bg-info-subtle text-info p-2 rounded-circle fs-6">
                  <i className="bi bi-cpu"></i>
                </span>
                <div>
                  <strong className="d-block text-dark">Readmission risk monitoring</strong>
                  <span className="text-muted small">
                    A modular clinical dashboard surfaces at-risk trends for informed follow-up.
                  </span>
                </div>
              </li>
            </ul>
          </div>
        </div>
      </div>

      <div className="row g-4 mb-5">
        <div className="col-md-6">
          <div className="portal-card card h-100 p-4 hover-shadow">
            <div className="d-flex align-items-center gap-3 mb-3">
              <div className="p-3 bg-primary-subtle text-primary rounded-4 fs-3">
                <i className="bi bi-person-check-fill"></i>
              </div>
              <div>
                <h4 className="fw-bold mb-0">For recovering patients</h4>
                <span className="text-muted small">Track recovery and alert your care team</span>
              </div>
            </div>
            <p className="text-muted mb-4">
              Complete a quick daily recovery check-in, review your health progress, and receive
              clear guidance when symptoms need attention.
            </p>
            <div className="mt-auto d-flex gap-2">
              <Link to="/login/patient" className="btn btn-primary flex-grow-1 fw-semibold">
                Sign in as patient
              </Link>
              <Link to="/register/patient" className="btn btn-outline-secondary fw-semibold">
                Register
              </Link>
            </div>
          </div>
        </div>

        <div className="col-md-6">
          <div className="portal-card card h-100 p-4 hover-shadow">
            <div className="d-flex align-items-center gap-3 mb-3">
              <div className="p-3 bg-info-subtle text-info rounded-4 fs-3">
                <i className="bi bi-hospital-fill"></i>
              </div>
              <div>
                <h4 className="fw-bold mb-0">For hospital care teams</h4>
                <span className="text-muted small">Triage flags and discharge monitoring</span>
              </div>
            </div>
            <p className="text-muted mb-4">
              Review cohort-level trends, prioritize at-risk patients, and coordinate timely clinical follow-up.
            </p>
            <div className="mt-auto">
              <Link to="/login/hospital" className="btn btn-dark w-100 fw-semibold">
                Sign in to hospital portal <i className="bi bi-arrow-right ms-1"></i>
              </Link>
            </div>
          </div>
        </div>
      </div>

    </div>
  );
};

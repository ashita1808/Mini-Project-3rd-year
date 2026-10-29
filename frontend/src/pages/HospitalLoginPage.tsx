import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

export const HospitalLoginPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const from = (location.state as any)?.from?.pathname || '/hospital/dashboard';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setLoading(true);

    try {
      const session = await login(email, password);
      if (session.role !== 'hospital_staff') {
        setErrorMessage('Access denied: This portal requires Hospital Staff clinical credentials.');
        setLoading(false);
        return;
      }
      navigate(from, { replace: true });
    } catch (err: any) {
      setErrorMessage(
        err.response?.data?.detail || 'Invalid staff credentials. Please check your username and password.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleUseDemoStaff = () => {
    setEmail('staff@carebridge.ai');
    setPassword('Hospital123!');
  };

  return (
    <div className="auth-shell container">
      <div className="row justify-content-center w-100">
        <div className="col-md-7 col-lg-5">
          <div className="auth-panel card p-4 p-md-5 bg-white">
            <div className="text-center mb-4">
              <span className="badge bg-dark-subtle text-dark rounded-circle p-3 fs-3 mb-2">
                <i className="bi bi-hospital"></i>
              </span>
              <h3 className="fw-bold mb-1">Hospital staff portal</h3>
              <p className="text-muted small mb-0">
                Review triage alerts and monitor post-discharge patient recovery
              </p>
            </div>

            {errorMessage && (
              <div className="alert alert-danger d-flex align-items-center gap-2 py-2" role="alert">
                <i className="bi bi-exclamation-triangle-fill flex-shrink-0"></i>
                <div className="small">{errorMessage}</div>
              </div>
            )}

            <form onSubmit={handleSubmit}>
              <div className="mb-3">
                <label className="form-label small fw-semibold">Staff work email</label>
                <div className="input-group">
                  <span className="input-group-text bg-light text-muted">
                    <i className="bi bi-person-badge"></i>
                  </span>
                  <input
                    type="email"
                    className="form-control"
                    placeholder="staff@carebridge.ai"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="mb-4">
                <label className="form-label small fw-semibold">Access password</label>
                <div className="input-group">
                  <span className="input-group-text bg-light text-muted">
                    <i className="bi bi-key"></i>
                  </span>
                  <input
                    type="password"
                    className="form-control"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                className="btn btn-dark w-100 py-2 fw-semibold shadow-sm mb-3"
                disabled={loading}
              >
                {loading ? (
                  <>
                    <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                    Authenticating clinical account...
                  </>
                ) : (
                  'Access triage dashboard'
                )}
              </button>
            </form>

            <div className="alert alert-info py-2 small mb-4">
              <i className="bi bi-lock-fill me-1"></i>
              <strong>Notice:</strong> Staff accounts are provisioned only through the administrator or the development seed script.
            </div>

          </div>
        </div>
      </div>
    </div>
  );
};

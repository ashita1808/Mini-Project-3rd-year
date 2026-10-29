import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

export const PatientLoginPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const from = (location.state as any)?.from?.pathname || '/patient/dashboard';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setLoading(true);

    try {
      const session = await login(email, password);
      if (session.role !== 'patient') {
        setErrorMessage('This login portal is reserved for patients. Please use the Hospital Staff login.');
        setLoading(false);
        return;
      }
      navigate(from, { replace: true });
    } catch (err: any) {
      setErrorMessage(
        err.response?.data?.detail || 'Login failed. Please check your email and password.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleUseDemo = (demoEmail: string) => {
    setEmail(demoEmail);
    setPassword('Patient123!');
  };

  return (
    <div className="auth-shell container">
      <div className="row justify-content-center w-100">
        <div className="col-md-7 col-lg-5">
          <div className="auth-panel card p-4 p-md-5 bg-white">
            <div className="text-center mb-4">
              <span className="badge bg-primary-subtle text-primary rounded-circle p-3 fs-3 mb-2">
                <i className="bi bi-person-heart"></i>
              </span>
              <h3 className="fw-bold mb-1">Patient portal sign in</h3>
              <p className="text-muted small mb-0">
                Access your daily recovery check-in and progress updates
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
                <label className="form-label small fw-semibold">Email address</label>
                <div className="input-group">
                  <span className="input-group-text bg-light text-muted">
                    <i className="bi bi-envelope"></i>
                  </span>
                  <input
                    type="email"
                    className="form-control"
                    placeholder="name@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="mb-4">
                <label className="form-label small fw-semibold">Password</label>
                <div className="input-group">
                  <span className="input-group-text bg-light text-muted">
                    <i className="bi bi-lock"></i>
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
                className="btn btn-primary w-100 py-2 fw-semibold shadow-sm mb-3"
                disabled={loading}
              >
                {loading ? (
                  <>
                    <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                    Authenticating...
                  </>
                ) : (
                  'Sign in to dashboard'
                )}
              </button>
            </form>

            <div className="text-center small text-muted mb-4">
              New here?{' '}
              <Link to="/register/patient" className="text-primary fw-semibold text-decoration-none">
                Create an account
              </Link>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
};

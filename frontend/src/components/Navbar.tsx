import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

export const Navbar: React.FC = () => {
  const { session, isAuthenticated, isPatient, isHospitalStaff, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <nav className="navbar navbar-expand-lg navbar-dark sticky-top shadow-sm">
      <div className="container">
        <Link className="navbar-brand d-flex align-items-center gap-2" to="/">
          <span className="badge bg-white text-primary rounded-circle p-2 fs-6">
            <i className="bi bi-heart-pulse-fill"></i>
          </span>
          <span className="fw-bold tracking-tight">CareBridge AI</span>
        </Link>

        <button
          className="navbar-toggler"
          type="button"
          data-bs-toggle="collapse"
          data-bs-target="#carebridgeNav"
          aria-controls="carebridgeNav"
          aria-expanded="false"
          aria-label="Toggle navigation"
        >
          <span className="navbar-toggler-icon"></span>
        </button>

        <div className="collapse navbar-collapse" id="carebridgeNav">
          <ul className="navbar-nav me-auto mb-2 mb-lg-0">
            <li className="nav-item">
              <Link className="nav-link text-white-50 hover-text-white" to="/">
                Home
              </Link>
            </li>
            {isPatient && (
              <>
                <li className="nav-item">
                  <Link className="nav-link text-white" to="/patient/dashboard">
                    <i className="bi bi-speedometer2 me-1"></i> Patient dashboard
                  </Link>
                </li>
                <li className="nav-item">
                  <Link className="nav-link text-white" to="/patient/checkin">
                    <i className="bi bi-clipboard2-pulse me-1"></i> Daily check-in
                  </Link>
                </li>
              </>
            )}
            {isHospitalStaff && (
              <li className="nav-item">
                <Link className="nav-link text-white" to="/hospital/dashboard">
                  <i className="bi bi-hospital me-1"></i> Hospital triage dashboard
                </Link>
              </li>
            )}
          </ul>

          <div className="d-flex align-items-center gap-2">
            {isAuthenticated ? (
              <div className="dropdown">
                <button
                  className="btn btn-outline-light dropdown-toggle d-flex align-items-center gap-2"
                  type="button"
                  id="userDropdown"
                  data-bs-toggle="dropdown"
                  aria-expanded="false"
                >
                  <i className="bi bi-person-circle"></i>
                  <span>{session?.name}</span>
                  <span className="badge bg-info text-dark text-capitalize ms-1">
                    {session?.role === 'hospital_staff' ? 'Hospital staff' : 'Patient'}
                  </span>
                </button>
                <ul className="dropdown-menu dropdown-menu-end shadow" aria-labelledby="userDropdown">
                  <li className="dropdown-header">
                    Signed in as <strong>{session?.name}</strong>
                  </li>
                  {session?.patientCode && (
                    <li>
                      <span className="dropdown-item-text text-muted small">
                        ID: {session.patientCode}
                      </span>
                    </li>
                  )}
                  <li><hr className="dropdown-divider" /></li>
                  <li>
                    <button className="dropdown-item text-danger" onClick={handleLogout}>
                      <i className="bi bi-box-arrow-right me-2"></i> Log out
                    </button>
                  </li>
                </ul>
              </div>
            ) : (
              <div className="d-flex gap-2 flex-wrap justify-content-end">
                <Link to="/login/patient" className="btn btn-light btn-sm text-primary fw-semibold">
                  <i className="bi bi-person me-1"></i> Patient login
                </Link>
                <Link to="/login/hospital" className="btn btn-outline-light btn-sm fw-semibold">
                  <i className="bi bi-hospital me-1"></i> Staff login
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
};

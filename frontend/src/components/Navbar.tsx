import React from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

export const Navbar: React.FC = () => {
  const { session, isAuthenticated, isPatient, isHospitalStaff, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <nav className="navbar navbar-expand-lg sticky-top app-navbar">
      <div className="container">
        <Link className="navbar-brand d-flex align-items-center gap-2" to="/">
          <span className="brand-mark"><i className="bi bi-heart-pulse-fill" /></span>
          <span className="brand-name">CareBridge<span> AI</span></span>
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
          <span className="navbar-toggler-icon" />
        </button>

        <div className="collapse navbar-collapse" id="carebridgeNav">
          <ul className="navbar-nav me-auto ms-lg-5 mb-2 mb-lg-0">
            <li className="nav-item">
              <NavLink className="nav-link" to="/" end>Home</NavLink>
            </li>
            {isPatient && (
              <>
                <li className="nav-item">
                  <NavLink className="nav-link" to="/patient/dashboard">My recovery</NavLink>
                </li>
                <li className="nav-item">
                  <NavLink className="nav-link" to="/patient/checkin">Daily check-in</NavLink>
                </li>
              </>
            )}
            {isHospitalStaff && (
              <li className="nav-item">
                <NavLink className="nav-link" to="/hospital/dashboard">Care team</NavLink>
              </li>
            )}
          </ul>

          <div className="d-flex align-items-center gap-2 navbar-actions">
            {isAuthenticated ? (
              <div className="dropdown">
                <button
                  className="btn account-button dropdown-toggle d-flex align-items-center gap-2"
                  type="button"
                  id="userDropdown"
                  data-bs-toggle="dropdown"
                  aria-expanded="false"
                >
                  <span className="account-avatar"><i className="bi bi-person-fill" /></span>
                  <span className="account-name">{session?.name}</span>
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
                      <i className="bi bi-box-arrow-right me-2" /> Log out
                    </button>
                  </li>
                </ul>
              </div>
            ) : (
              <>
                <Link to="/login/patient" className="nav-login-link">Patient login</Link>
                <Link to="/login/hospital" className="btn btn-primary btn-sm">Staff sign in <i className="bi bi-arrow-up-right ms-1" /></Link>
              </>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
};

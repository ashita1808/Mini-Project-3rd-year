import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

type AccountType = 'patient' | 'hospital';

export const PatientRegisterPage: React.FC<{ initialAccountType?: AccountType }> = ({
  initialAccountType = 'patient',
}) => {
  const [accountType, setAccountType] = useState<AccountType>(initialAccountType);
  const [hospitalName, setHospitalName] = useState('');
  const [hospitalInviteCode, setHospitalInviteCode] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [age, setAge] = useState<number | ''>(55);
  const [contact, setContact] = useState('');
  const [condition, setCondition] = useState('Congestive Heart Failure');
  const [dischargeDate, setDischargeDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const { registerPatient, registerHospital } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    if (accountType === 'patient' && (!age || age < 1 || age > 120)) {
      setErrorMessage('Please enter a valid age between 1 and 120.');
      return;
    }

    setLoading(true);

    try {
      if (accountType === 'hospital') {
        await registerHospital({
          hospital_name: hospitalName,
          email,
          password,
        });
        navigate('/hospital/dashboard');
      } else {
        await registerPatient({
          name,
          email,
          password,
          age: Number(age),
          contact: contact || undefined,
          condition,
          discharge_date: dischargeDate,
          hospital_invite_code: hospitalInviteCode.trim(),
        });
        navigate('/patient/dashboard');
      }
    } catch (err: any) {
      setErrorMessage(
        err.response?.data?.detail || 'Registration failed. Please check the entered information.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container py-4">
      <div className="row justify-content-center">
        <div className="col-md-9 col-lg-7">
          <div className="card shadow-sm border-0 rounded-4 p-4 bg-white">
            <div className="text-center mb-4">
              <span className="badge bg-success-subtle text-success rounded-circle p-3 fs-3 mb-2">
                <i className="bi bi-person-plus-fill"></i>
              </span>
              <h3 className="fw-bold">
                {accountType === 'hospital' ? 'Register Your Hospital' : 'Register as a New Patient'}
              </h3>
              <p className="text-muted small">
                {accountType === 'hospital'
                  ? 'Create a hospital workspace and invite patients to join your care team.'
                  : 'Enroll in CareBridge AI post-discharge monitoring and connect with your hospital care team.'}
              </p>
            </div>

            <div className="btn-group w-100 mb-4" role="group" aria-label="Account type">
              <button
                type="button"
                className={`btn ${accountType === 'patient' ? 'btn-primary' : 'btn-outline-primary'}`}
                onClick={() => setAccountType('patient')}
              >
                Patient
              </button>
              <button
                type="button"
                className={`btn ${accountType === 'hospital' ? 'btn-primary' : 'btn-outline-primary'}`}
                onClick={() => setAccountType('hospital')}
              >
                Hospital
              </button>
            </div>

            {errorMessage && (
              <div className="alert alert-danger d-flex align-items-center gap-2 py-2" role="alert">
                <i className="bi bi-exclamation-triangle-fill flex-shrink-0"></i>
                <div className="small">{errorMessage}</div>
              </div>
            )}

            <form onSubmit={handleSubmit}>
              <div className="row g-3">
                {accountType === 'hospital' && (
                  <div className="col-12">
                    <label className="form-label small fw-semibold">Hospital / Care Organization Name *</label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="e.g. City General Hospital"
                      value={hospitalName}
                      onChange={(e) => setHospitalName(e.target.value)}
                      minLength={2}
                      maxLength={150}
                      required
                    />
                  </div>
                )}
                {accountType === 'patient' && (
                  <div className="col-md-6">
                    <label className="form-label small fw-semibold">Full Legal Name *</label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="e.g. Ramesh Chandra"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required
                    />
                  </div>
                )}
                <div className="col-md-6">
                  <label className="form-label small fw-semibold">Email Address *</label>
                  <input
                    type="email"
                    className="form-control"
                    placeholder={accountType === 'hospital' ? 'name@hospital.org' : 'name@example.com'}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
                <div className="col-md-6">
                  <label className="form-label small fw-semibold">Password *</label>
                  <input
                    type="password"
                    className="form-control"
                    placeholder="Minimum 6 characters"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    minLength={6}
                    required
                  />
                </div>
                {accountType === 'patient' && (
                  <>
                    <div className="col-md-3">
                      <label className="form-label small fw-semibold">Age (Years) *</label>
                      <input
                        type="number"
                        className="form-control"
                        placeholder="e.g. 58"
                        value={age}
                        onChange={(e) => setAge(e.target.value ? Number(e.target.value) : '')}
                        min={1}
                        max={120}
                        required
                      />
                    </div>

                    <div className="col-md-3">
                      <label className="form-label small fw-semibold">Contact Phone</label>
                      <input
                        type="tel"
                        className="form-control"
                        placeholder="+91 98765 43210"
                        value={contact}
                        onChange={(e) => setContact(e.target.value)}
                      />
                    </div>

                    <div className="col-md-7">
                      <label className="form-label small fw-semibold">Discharge Condition / Procedure *</label>
                      <select
                        className="form-select"
                        value={condition}
                        onChange={(e) => setCondition(e.target.value)}
                        required
                      >
                        <option value="Congestive Heart Failure">Congestive Heart Failure (CHF)</option>
                        <option value="Total Knee Replacement">Total Knee Replacement (TKR)</option>
                        <option value="Total Hip Replacement">Total Hip Replacement (THR)</option>
                        <option value="Coronary Artery Bypass Graft (CABG)">Coronary Artery Bypass Graft (CABG)</option>
                        <option value="Laparoscopic Cholecystectomy">Laparoscopic Cholecystectomy</option>
                        <option value="Pneumonia Recovery">Pneumonia Post-Inpatient Recovery</option>
                        <option value="Chronic Kidney Disease">Chronic Kidney Disease (Stage 3/4)</option>
                        <option value="Other Post-Surgical Recovery">Other Post-Surgical Recovery</option>
                      </select>
                    </div>

                    <div className="col-md-5">
                      <label className="form-label small fw-semibold">Hospital Discharge Date *</label>
                      <input
                        type="date"
                        className="form-control"
                        value={dischargeDate}
                        onChange={(e) => setDischargeDate(e.target.value)}
                        required
                      />
                    </div>
                    <div className="col-12">
                      <label className="form-label small fw-semibold">Hospital Invite Code *</label>
                      <input
                        type="text"
                        className="form-control text-uppercase"
                        placeholder="Ask your hospital care team for its invite code"
                        value={hospitalInviteCode}
                        onChange={(e) => setHospitalInviteCode(e.target.value.toUpperCase())}
                        minLength={8}
                        maxLength={32}
                        required
                      />
                    </div>
                  </>
                )}
              </div>

              <div className="alert alert-secondary py-2 mt-4 small text-muted">
                <i className="bi bi-shield-check me-1 text-primary"></i>
                {accountType === 'hospital'
                  ? 'Your hospital invite code will be available in the dashboard after registration.'
                  : "Your daily check-in responses will be available only to the hospital that issued your invite code."}
              </div>

              <button
                type="submit"
                className="btn btn-primary w-100 py-2 fw-semibold shadow-sm mb-3"
                disabled={loading}
              >
                {loading ? (
                  <>
                    <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                    Creating Account...
                  </>
                ) : (
                  accountType === 'hospital'
                    ? 'Create Hospital Account'
                    : 'Complete Registration & Sign In'
                )}
              </button>
            </form>

            <div className="text-center small text-muted">
              Already registered?{' '}
              <Link
                to={accountType === 'hospital' ? '/login/hospital' : '/login/patient'}
                className="text-primary fw-semibold text-decoration-none"
              >
                Sign in here
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

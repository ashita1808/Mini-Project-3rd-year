import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

const features = [
  {
    icon: 'bi-mic',
    title: 'A check-in that feels like a conversation',
    description:
      'Share a daily update in your own words, by voice or text, alongside a few simple recovery questions.',
    tone: 'teal',
  },
  {
    icon: 'bi-translate',
    title: 'Care that speaks your language',
    description:
      'Send notes in a supported language. Original messages are retained, with machine translations clearly identified.',
    tone: 'blue',
  },
  {
    icon: 'bi-heart-pulse',
    title: 'Recovery, seen day by day',
    description:
      'Keep check-ins, medication adherence, and reported symptoms together in one clear recovery history.',
    tone: 'violet',
  },
  {
    icon: 'bi-bell',
    title: 'The right concerns, surfaced',
    description:
      'Reported symptoms can create review flags so hospital teams can prioritize follow-up.',
    tone: 'coral',
  },
];

export const LandingPage: React.FC = () => {
  const { isAuthenticated, isPatient, isHospitalStaff } = useAuth();
  const dashboardPath = isHospitalStaff ? '/hospital/dashboard' : '/patient/dashboard';

  return (
    <div className="landing-page">
      <section className="landing-hero">
        <div className="container">
          <div className="row align-items-center g-5">
            <div className="col-lg-6">
              <div className="eyebrow"><span className="eyebrow-dot" /> Recovery support, beyond discharge</div>
              <h1>Your recovery,<br /><span>our priority.</span></h1>
              <p className="hero-copy">
                Thoughtful, AI-powered check-ins help you stay connected to your care team
                while you heal at home. A little more support, every day.
              </p>
              <div className="hero-actions">
                {isAuthenticated ? (
                  <Link to={dashboardPath} className="btn btn-primary btn-lg">
                    Go to your dashboard <i className="bi bi-arrow-up-right ms-2" />
                  </Link>
                ) : (
                  <>
                    <Link to="/login/patient" className="btn btn-primary btn-lg">
                      <i className="bi bi-person-heart me-2" /> Patient login
                    </Link>
                    <Link to="/login/hospital" className="btn btn-outline-primary btn-lg">
                      <i className="bi bi-hospital me-2" /> Hospital staff
                    </Link>
                  </>
                )}
              </div>
              <div className="hero-assurance">
                <span><i className="bi bi-shield-check" /> Your care, connected</span>
                <span><i className="bi bi-chat-heart" /> Here for the in-between</span>
              </div>
            </div>
            <div className="col-lg-6">
              <div className="hero-visual">
                <img
                  src="https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&w=1100&q=85"
                  alt="Doctor ready to support a patient's recovery"
                  fetchPriority="high"
                />
                <div className="hero-photo-shade" />
                <div className="photo-caption">
                  <span className="caption-icon"><i className="bi bi-heart-pulse-fill" /></span>
                  <div>
                    <strong>Care continues at home</strong>
                    <span>Small check-ins. Meaningful support.</span>
                  </div>
                </div>
                <div className="floating-care-note">
                  <span className="care-note-icon"><i className="bi bi-chat-dots-fill" /></span>
                  <div><strong>Here when you need us</strong><small>One day at a time</small></div>
                  <i className="bi bi-check-circle-fill care-note-check" />
                </div>
                <div className="visual-orbit orbit-one" />
                <div className="visual-orbit orbit-two" />
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="care-strip" aria-label="CareBridge platform highlights">
        <div className="container">
          <span className="care-strip-label">A more connected recovery</span>
          <div className="care-strip-items">
            <span><i className="bi bi-telephone-inbound" /> Daily voice & text check-ins</span>
            <span><i className="bi bi-translate" /> Multilingual updates</span>
            <span><i className="bi bi-activity" /> Recovery monitoring</span>
            <span><i className="bi bi-bell" /> Timely care-team alerts</span>
          </div>
        </div>
      </section>

      <section className="feature-section" id="how-it-works">
        <div className="container">
          <div className="section-heading">
            <span className="eyebrow">A bridge to feeling better</span>
            <h2>Support that stays with you.</h2>
            <p>Recovery doesn't stop at the hospital door. CareBridge helps keep the conversation going.</p>
          </div>
          <div className="row g-4">
            {features.map((feature, index) => (
              <div className="col-sm-6 col-xl-3" key={feature.title}>
                <article className="feature-card">
                  <div className={`feature-icon ${feature.tone}`}><i className={`bi ${feature.icon}`} /></div>
                  <span className="feature-number">0{index + 1}</span>
                  <h3>{feature.title}</h3>
                  <p>{feature.description}</p>
                  <span className="feature-arrow" aria-hidden="true"><i className="bi bi-arrow-up-right" /></span>
                </article>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="portal-section">
        <div className="container">
          <div className="portal-banner">
            <div className="portal-banner-copy">
              <span className="eyebrow eyebrow-light">Care works better together</span>
              <h2>One bridge.<br />Two ways to connect.</h2>
              <p>Patients can share how they're feeling. Hospital teams can follow recovery and review concerns.</p>
            </div>
            <div className="portal-options">
              <Link to={isPatient && isAuthenticated ? dashboardPath : '/login/patient'} className="portal-option">
                <span className="portal-option-icon"><i className="bi bi-person-heart" /></span>
                <span><strong>I'm a patient</strong><small>Check in and follow your recovery</small></span>
                <i className="bi bi-arrow-up-right portal-option-arrow" />
              </Link>
              <Link to={isHospitalStaff && isAuthenticated ? dashboardPath : '/login/hospital'} className="portal-option">
                <span className="portal-option-icon"><i className="bi bi-hospital" /></span>
                <span><strong>I'm on a care team</strong><small>Monitor patients and review alerts</small></span>
                <i className="bi bi-arrow-up-right portal-option-arrow" />
              </Link>
              {!isAuthenticated && (
                <Link to="/register/patient" className="portal-register">
                  New to CareBridge? Create a patient account <i className="bi bi-arrow-right ms-1" />
                </Link>
              )}
            </div>
            <div className="portal-decoration portal-decoration-one" />
            <div className="portal-decoration portal-decoration-two" />
          </div>
        </div>
      </section>
    </div>
  );
};

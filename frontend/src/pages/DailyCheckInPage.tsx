
import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { checkinService } from '../services/checkinService';
import { CheckIn, CheckInInput } from '../types';

type VoiceRecognitionResult = ArrayLike<{ transcript: string }>;
type VoiceRecognitionEvent = Event & {
  resultIndex: number;
  results: ArrayLike<VoiceRecognitionResult>;
};
type VoiceRecognitionErrorEvent = Event & { error: string };

interface VoiceRecognition extends EventTarget {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: VoiceRecognitionEvent) => void) | null;
  onerror: ((event: VoiceRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type VoiceRecognitionConstructor = new () => VoiceRecognition;

const OFFLINE_TRANSLATION_EXAMPLES: Record<
  CheckInInput['patient_language'],
  string
> = {
  hindi: 'आज मुझे बुखार है।',
  marathi: 'मला आज ताप आहे।',
  bengali: 'আজ আমার জ্বর আছে।',
  tamil: 'எனக்கு இன்று காய்ச்சல் உள்ளது.',
  english: 'I have a fever today.',
};

declare global {
  interface Window {
    SpeechRecognition?: VoiceRecognitionConstructor;
    webkitSpeechRecognition?: VoiceRecognitionConstructor;
  }
}

export const DailyCheckInPage: React.FC = () => {
  const location = useLocation();
  const initialMessage =
    (location.state as { initialMessage?: string } | null)?.initialMessage ?? '';

  const [reportedMood, setReportedMood] = useState('good');
  const [fever, setFever] = useState(false);
  const [increasedPain, setIncreasedPain] = useState(false);
  const [woundChoice, setWoundChoice] = useState<'yes' | 'no' | 'na'>('no');
  const [weightGainSwelling, setWeightGainSwelling] = useState(false);
  const [medicationAdherence, setMedicationAdherence] = useState(true);
  const [additionalNotes, setAdditionalNotes] = useState(initialMessage);
  const [patientLanguage, setPatientLanguage] =
    useState<CheckInInput['patient_language']>('hindi');

  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [submittedCheckin, setSubmittedCheckin] = useState<CheckIn | null>(null);
  const [voiceStatus, setVoiceStatus] = useState('');
  const [voiceError, setVoiceError] = useState('');

  const navigate = useNavigate();
  const recognitionRef = useRef<VoiceRecognition | null>(null);

  const voiceRequested =
    (location.state as { entryMode?: string } | null)?.entryMode === 'voice';

  // Stop microphone and speech when the page is closed.
  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.onresult = null;
        recognitionRef.current.onerror = null;
        recognitionRef.current.onend = null;
        recognitionRef.current.stop();
      }

      window.speechSynthesis?.cancel();
    };
  }, []);

  // Multilingual text-to-speech.
  const speakQuestion = () => {
    if (!('speechSynthesis' in window)) {
      setVoiceError('Speech output is not supported in this browser.');
      return;
    }

    const questions: Record<CheckInInput['patient_language'], string> = {
      hindi: 'आज आप अपनी ऊर्जा और स्वास्थ्य को कैसा महसूस कर रहे हैं?',
      marathi: 'आज तुम्हाला तुमची ऊर्जा आणि तब्येत कशी वाटत आहे?',
      bengali: 'আজ আপনার শক্তি এবং শরীর কেমন লাগছে?',
      tamil: 'இன்று உங்கள் உடல்நிலையும் ஆற்றலும் எப்படி இருக்கிறது?',
      english: 'How would you describe your overall energy and feeling today?',
    };

    const locales: Record<CheckInInput['patient_language'], string> = {
      hindi: 'hi-IN',
      marathi: 'mr-IN',
      bengali: 'bn-IN',
      tamil: 'ta-IN',
      english: 'en-IN',
    };

    setVoiceError('');
    window.speechSynthesis.cancel();

    const speech = new SpeechSynthesisUtterance(
      questions[patientLanguage]
    );

    speech.lang = locales[patientLanguage];
    speech.rate = 0.9;
    speech.pitch = 1;

    speech.onerror = () => {
      setVoiceError('Unable to play the spoken question. Please try again.');
    };

    window.speechSynthesis.speak(speech);
  };

  // Existing speech-to-text functionality.
  const toggleVoiceInput = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
      return;
    }

    const Recognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!Recognition) {
      setVoiceError(
        'Voice dictation is not supported in this browser. You can still type your update below.'
      );
      return;
    }

    const recognition = new Recognition();

    const speechLocale: Record<CheckInInput['patient_language'], string> = {
      hindi: 'hi-IN',
      marathi: 'mr-IN',
      bengali: 'bn-IN',
      tamil: 'ta-IN',
      english: 'en-IN',
    };

    recognition.lang = speechLocale[patientLanguage];
    recognition.continuous = true;
    recognition.interimResults = false;

    recognition.onresult = (event) => {
      const transcript = Array.from(event.results)
        .slice(event.resultIndex)
        .map((result) => result[0]?.transcript ?? '')
        .filter(Boolean)
        .join(' ')
        .trim();

      if (transcript) {
        setAdditionalNotes((current) =>
          `${current}${current.trim() ? ' ' : ''}${transcript}`
        );
      }
    };

    recognition.onerror = (event) => {
      setVoiceError(
        event.error === 'not-allowed'
          ? 'Microphone access was denied. Allow microphone access in your browser or type your update.'
          : 'Voice dictation stopped. Please review your message or try again.'
      );

      setVoiceStatus('');
      recognitionRef.current = null;
    };

    recognition.onend = () => {
      setVoiceStatus('');
      recognitionRef.current = null;
    };

    setVoiceError('');
    setVoiceStatus('Listening… speak your update, then select Stop.');

    recognitionRef.current = recognition;
    recognition.start();
  };

  // Submit check-in to backend.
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
        patient_language: patientLanguage,
        additional_notes: additionalNotes || undefined,
      });

      setSubmittedCheckin(response);
    } catch (err: any) {
      setErrorMessage(
        err.response?.data?.detail ||
          'Unable to submit check-in to server. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  // Confirmation screen.
  if (submittedCheckin) {
    const hasFlags =
      submittedCheckin.flags && submittedCheckin.flags.length > 0;

    const isCritical = submittedCheckin.flags?.some(
      (f) => f.severity === 'high'
    );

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

              <h3 className="fw-bold mb-2">
                Check-in Successfully Saved
              </h3>

              <p className="text-muted small mb-4">
                Your daily health update has been recorded in the CareBridge database.
              </p>

              {submittedCheckin.original_notes && (
                <div className="text-start bg-light border rounded-3 p-3 mb-4">
                  <div className="mb-3">
                    <strong className="small">
                      Your original message ({submittedCheckin.language_name}):
                    </strong>

                    <p
                      className="mb-0 mt-1"
                      style={{ whiteSpace: 'pre-wrap' }}
                    >
                      {submittedCheckin.original_notes}
                    </p>
                  </div>

                  {submittedCheckin.translation_status === 'translated' && (
                    <div className="mb-2">
                      <strong className="small">
                        Offline demo English translation:
                      </strong>

                      <p className="mb-0 mt-1">
                        {submittedCheckin.english_translation}
                      </p>
                    </div>
                  )}

                  {submittedCheckin.translation_status === 'not_required' && (
                    <p className="small text-muted mb-2">
                      Translation was not needed for this message.
                    </p>
                  )}

                  {submittedCheckin.translation_status === 'failed' && (
                    <div
                      className="alert alert-warning small py-2 mb-2"
                      role="status"
                    >
                      {submittedCheckin.translation_error ||
                        'Translation is unavailable.'}{' '}
                      Your original message was saved; no translation was generated.
                    </div>
                  )}

                  <small className="text-muted">
                    This offline demo only translates listed sample sentences. Clinical staff must verify translations.
                  </small>
                </div>
              )}

              <div
                className={`alert ${
                  isCritical
                    ? 'alert-danger'
                    : hasFlags
                    ? 'alert-warning'
                    : 'alert-success'
                } text-start p-3 rounded-3 mb-4`}
              >
                <div className="fw-bold mb-1">
                  <i className="bi bi-info-circle-fill me-1"></i>
                  Care Team Advisory:
                </div>

                <div className="small">
                  {submittedCheckin.urgent_advisory}
                </div>
              </div>

              {hasFlags && (
                <div className="text-start bg-light p-3 rounded-3 mb-4">
                  <span className="small fw-semibold text-muted text-uppercase d-block mb-2">
                    Flags Generated for Staff Review ({submittedCheckin.flags?.length}):
                  </span>

                  <ul className="list-unstyled mb-0 d-flex flex-column gap-2">
                    {submittedCheckin.flags?.map((flag) => (
                      <li
                        key={flag.id}
                        className="small d-flex align-items-start gap-2"
                      >
                        <span
                          className={`badge ${
                            flag.severity === 'high'
                              ? 'bg-danger'
                              : 'bg-warning text-dark'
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
                <Link
                  to="/patient/dashboard"
                  className="btn btn-primary w-100 py-2 fw-semibold"
                >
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
    <div className="container dashboard-page">
      <div className="row justify-content-center">
        <div className="col-md-9 col-lg-7">
          <div className="card shadow-sm border-0 rounded-4 p-4 bg-white">
            <div className="mb-4">
              <span className="badge bg-primary-subtle text-primary mb-2">
                <i className="bi bi-clipboard2-pulse"></i> Daily Recovery Check
              </span>

              <h3 className="fw-bold mb-1">
                How Are You Feeling Today?
              </h3>

              {/* NEW: Speak the first health question. */}
              <button
                type="button"
                className="btn btn-outline-primary btn-sm mt-2 mb-2"
                onClick={speakQuestion}
              >
                <i className="bi bi-volume-up me-2"></i>
                Listen to Question
              </button>

              <p className="text-muted small">
                Answer these simple questions to help your surgical care team monitor your healing.
              </p>
            </div>

            {voiceRequested && (
              <div className="alert alert-info py-2 small" role="status">
                <i className="bi bi-mic me-1" />
                To speak your update, select “Dictate a voice note” below. Your browser may ask for microphone permission.
              </div>
            )}

            {errorMessage && (
              <div
                className="alert alert-danger py-2 d-flex align-items-center gap-2 mb-4"
                role="alert"
              >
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
                        reportedMood === item.value
                          ? `btn-${item.color}`
                          : 'btn-outline-secondary bg-white'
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
                    <div className="text-muted small">
                      Temperature ≥ 100.4°F (38°C)
                    </div>
                  </div>

                  <div className="btn-group btn-group-sm" role="group">
                    <button
                      type="button"
                      className={`btn ${
                        fever
                          ? 'btn-danger'
                          : 'btn-outline-secondary bg-white'
                      }`}
                      onClick={() => setFever(true)}
                    >
                      Yes
                    </button>

                    <button
                      type="button"
                      className={`btn ${
                        !fever
                          ? 'btn-success'
                          : 'btn-outline-secondary bg-white'
                      }`}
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
                    <div className="text-muted small">
                      Noticeably higher than your baseline discharge pain
                    </div>
                  </div>

                  <div className="btn-group btn-group-sm" role="group">
                    <button
                      type="button"
                      className={`btn ${
                        increasedPain
                          ? 'btn-danger'
                          : 'btn-outline-secondary bg-white'
                      }`}
                      onClick={() => setIncreasedPain(true)}
                    >
                      Yes
                    </button>

                    <button
                      type="button"
                      className={`btn ${
                        !increasedPain
                          ? 'btn-success'
                          : 'btn-outline-secondary bg-white'
                      }`}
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
                    <div className="text-muted small">
                      At or around your surgical incision site
                    </div>
                  </div>

                  <div className="btn-group btn-group-sm" role="group">
                    <button
                      type="button"
                      className={`btn ${
                        woundChoice === 'yes'
                          ? 'btn-danger'
                          : 'btn-outline-secondary bg-white'
                      }`}
                      onClick={() => setWoundChoice('yes')}
                    >
                      Yes
                    </button>

                    <button
                      type="button"
                      className={`btn ${
                        woundChoice === 'no'
                          ? 'btn-success'
                          : 'btn-outline-secondary bg-white'
                      }`}
                      onClick={() => setWoundChoice('no')}
                    >
                      No
                    </button>

                    <button
                      type="button"
                      className={`btn ${
                        woundChoice === 'na'
                          ? 'btn-secondary'
                          : 'btn-outline-secondary bg-white'
                      }`}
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
                    <div className="text-muted small">
                      E.g., swollen ankles, feet, or rapid weight jump
                    </div>
                  </div>

                  <div className="btn-group btn-group-sm" role="group">
                    <button
                      type="button"
                      className={`btn ${
                        weightGainSwelling
                          ? 'btn-danger'
                          : 'btn-outline-secondary bg-white'
                      }`}
                      onClick={() => setWeightGainSwelling(true)}
                    >
                      Yes
                    </button>

                    <button
                      type="button"
                      className={`btn ${
                        !weightGainSwelling
                          ? 'btn-success'
                          : 'btn-outline-secondary bg-white'
                      }`}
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
                    <div className="text-muted small">
                      Taking all scheduled discharge medications
                    </div>
                  </div>

                  <div className="btn-group btn-group-sm" role="group">
                    <button
                      type="button"
                      className={`btn ${
                        medicationAdherence
                          ? 'btn-success'
                          : 'btn-outline-secondary bg-white'
                      }`}
                      onClick={() => setMedicationAdherence(true)}
                    >
                      Yes
                    </button>

                    <button
                      type="button"
                      className={`btn ${
                        !medicationAdherence
                          ? 'btn-warning text-dark'
                          : 'btn-outline-secondary bg-white'
                      }`}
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

                <label
                  className="form-label small d-block mb-1"
                  htmlFor="patient-language"
                >
                  Message language
                </label>

                <select
                  id="patient-language"
                  className="form-select mb-2"
                  value={patientLanguage}
                  onChange={(e) =>
                    setPatientLanguage(
                      e.target.value as CheckInInput['patient_language']
                    )
                  }
                >
                  <option value="hindi">Hindi</option>
                  <option value="marathi">Marathi</option>
                  <option value="bengali">Bengali</option>
                  <option value="tamil">Tamil</option>
                  <option value="english">English</option>
                </select>

                <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-2">
                  <label
                    className="form-label small mb-0"
                    htmlFor="additional-notes"
                  >
                    Your message
                  </label>

                  <button
                    type="button"
                    className={`btn btn-sm ${
                      voiceStatus
                        ? 'btn-danger'
                        : 'btn-outline-primary'
                    }`}
                    onClick={toggleVoiceInput}
                    aria-pressed={Boolean(voiceStatus)}
                  >
                    <i
                      className={`bi ${
                        voiceStatus
                          ? 'bi-stop-circle'
                          : 'bi-mic'
                      } me-1`}
                    />

                    {voiceStatus
                      ? 'Stop dictation'
                      : 'Dictate a voice note'}
                  </button>
                </div>

                <textarea
                  id="additional-notes"
                  className="form-control"
                  rows={3}
                  placeholder={OFFLINE_TRANSLATION_EXAMPLES[patientLanguage]}
                  value={additionalNotes}
                  onChange={(e) => setAdditionalNotes(e.target.value)}
                  maxLength={1000}
                ></textarea>

                <button
                  type="button"
                  className="btn btn-link btn-sm px-0"
                  onClick={() =>
                    setAdditionalNotes(
                      OFFLINE_TRANSLATION_EXAMPLES[patientLanguage]
                    )
                  }
                >
                  Use offline demo sentence
                </button>
                <small className="text-muted d-block">
                  Offline demo only translates its listed synthetic sentences. Other
                  text is saved in its original language without translation.
                </small>

                {voiceStatus && (
                  <small
                    className="text-primary d-block mt-2"
                    role="status"
                  >
                    {voiceStatus}
                  </small>
                )}

                {voiceError && (
                  <small
                    className="text-danger d-block mt-2"
                    role="alert"
                  >
                    {voiceError}
                  </small>
                )}

                <small className="text-muted">
                  Voice is transcribed by your browser; audio is not saved.
                  Review the transcript before submitting.                   English demo translations use a local phrasebook and must be
                  verified by clinical staff.
                </small>
              </div>

              {/* Safety Disclaimer */}
              <div className="alert alert-secondary py-2 small mb-4">
                <i className="bi bi-shield-exclamation me-1 text-danger"></i>
                <strong>Notice:</strong> This app does not change medication
                doses or replace emergency medical advice. If you have an
                urgent medical emergency, call emergency services immediately.
              </div>

              <div className="d-flex gap-2">
                <button
                  type="submit"
                  className="btn btn-primary py-2 fw-semibold flex-grow-1 shadow-sm"
                  disabled={loading}
                >
                  {loading ? (
                    <>
                      <span
                        className="spinner-border spinner-border-sm me-2"
                        role="status"
                        aria-hidden="true"
                      ></span>

                      <span role="status" aria-live="polite">
                        {additionalNotes && patientLanguage !== 'english'
                          ? 'Saving message and translating...'
                          : 'Saving check-in...'}
                      </span>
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

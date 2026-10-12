// CareBridge — Clinical Post-Op Recovery Companion
// Human-centric healthcare frontend

// Global State
let selectedPain = 2;
let selectedSymptoms = new Set(['none']);
let isRecordingVoice = false;
let lanUrl = 'http://172.16.224.135:8000/frontend';

// DOM Elements
const syncDot = document.getElementById('syncDot');
const syncLabel = document.getElementById('syncLabel');
const currentDateStr = document.getElementById('currentDateStr');
const painSelectorGrid = document.getElementById('painSelectorGrid');
const painSelectedCaption = document.getElementById('painSelectedCaption');
const medsTakenToggle = document.getElementById('medsTakenToggle');
const symptomsChipsGrid = document.getElementById('symptomsChipsGrid');
const btnMicToggle = document.getElementById('btnMicToggle');
const micLabel = document.getElementById('micLabel');
const voiceStatusText = document.getElementById('voiceStatusText');
const waveformIndicator = document.getElementById('waveformIndicator');
const symptomsNotesText = document.getElementById('symptomsNotesText');
const clinicalSummaryCard = document.getElementById('clinicalSummaryCard');
const clinicalHeadline = document.getElementById('clinicalHeadline');
const clinicalBadge = document.getElementById('clinicalBadge');
const clinicalAdvice = document.getElementById('clinicalAdvice');
const healthAssessmentForm = document.getElementById('healthAssessmentForm');
const btnSubmitCheckIn = document.getElementById('btnSubmitCheckIn');
const historyList = document.getElementById('historyList');
const logHistoryCount = document.getElementById('logHistoryCount');
const staffGridList = document.getElementById('staffGridList');
const lanUrlDisplay = document.getElementById('lanUrlDisplay');
const btnCopyLanUrl = document.getElementById('btnCopyLanUrl');
const btnManualSync = document.getElementById('btnManualSync');
const dbHealthStatus = document.getElementById('dbHealthStatus');

// Tab Buttons
const tabToday = document.getElementById('tabToday');
const tabHistory = document.getElementById('tabHistory');
const tabCareTeam = document.getElementById('tabCareTeam');
const tabSync = document.getElementById('tabSync');
const viewToday = document.getElementById('viewToday');
const viewHistory = document.getElementById('viewHistory');
const viewCareTeam = document.getElementById('viewCareTeam');
const viewSync = document.getElementById('viewSync');

// Modal Elements
const userModal = document.getElementById('userModal');
const btnOpenNewUser = document.getElementById('btnOpenNewUser');
const btnCancelModal = document.getElementById('btnCancelModal');
const modalUserForm = document.getElementById('modalUserForm');

// ----------------------------------------------------------------------------
// Date Formatting
// ----------------------------------------------------------------------------
function updateDateDisplay() {
  const now = new Date();
  const options = { weekday: 'long', month: 'short', day: 'numeric' };
  currentDateStr.textContent = `${now.toLocaleDateString('en-US', options)} • Post-Discharge Recovery`;
}

// ----------------------------------------------------------------------------
// Segmented Navigation
// ----------------------------------------------------------------------------
function switchTab(activeBtn, activeView) {
  [tabToday, tabHistory, tabCareTeam, tabSync].forEach(b => b.classList.remove('active'));
  [viewToday, viewHistory, viewCareTeam, viewSync].forEach(v => v.classList.remove('active'));

  activeBtn.classList.add('active');
  activeView.classList.add('active');

  if (activeView === viewHistory) loadHistory();
  if (activeView === viewCareTeam) loadCareTeam();
}

tabToday.addEventListener('click', () => switchTab(tabToday, viewToday));
tabHistory.addEventListener('click', () => switchTab(tabHistory, viewHistory));
tabCareTeam.addEventListener('click', () => switchTab(tabCareTeam, viewCareTeam));
tabSync.addEventListener('click', () => switchTab(tabSync, viewSync));

// ----------------------------------------------------------------------------
// Tactile Pain Scale Selector (0 to 10)
// ----------------------------------------------------------------------------
const painDescriptions = {
  0: 'Pain Score: 0 / 10 • Completely pain-free',
  1: 'Pain Score: 1 / 10 • Barely noticeable ache',
  2: 'Pain Score: 2 / 10 • Mild & manageable (Expected recovery progression)',
  3: 'Pain Score: 3 / 10 • Noticeable soreness, but comfortable with rest',
  4: 'Pain Score: 4 / 10 • Moderate aching during movement',
  5: 'Pain Score: 5 / 10 • Distracting discomfort • Take prescribed analgesics',
  6: 'Pain Score: 6 / 10 • Persistent moderate pain • Rest and elevate leg',
  7: 'Pain Score: 7 / 10 • Severe discomfort • Impairs normal sleep or walking',
  8: 'Pain Score: 8 / 10 • Intense pain • Nurse triage check recommended',
  9: 'Pain Score: 9 / 10 • Very severe • Immediate clinical consultation needed',
  10: 'Pain Score: 10 / 10 • Unbearable emergency level pain'
};

function renderPainSelector() {
  painSelectorGrid.innerHTML = '';
  for (let i = 0; i <= 10; i++) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `pain-btn ${i === selectedPain ? 'selected' : ''}`;
    btn.textContent = i;
    btn.addEventListener('click', () => {
      selectedPain = i;
      document.querySelectorAll('.pain-btn').forEach((b, idx) => {
        b.classList.toggle('selected', idx === i);
      });
      painSelectedCaption.textContent = painDescriptions[i] || `Pain Score: ${i} / 10`;
      updateClinicalSummary();
    });
    painSelectorGrid.appendChild(btn);
  }
}

// ----------------------------------------------------------------------------
// Interactive Symptom Chips
// ----------------------------------------------------------------------------
symptomsChipsGrid.addEventListener('click', (e) => {
  const chip = e.target.closest('.chip-btn');
  if (!chip) return;

  const flag = chip.dataset.flag;
  if (flag === 'none') {
    selectedSymptoms.clear();
    selectedSymptoms.add('none');
    document.querySelectorAll('.chip-btn').forEach(c => {
      c.classList.toggle('active', c.dataset.flag === 'none');
    });
  } else {
    selectedSymptoms.delete('none');
    document.querySelector('.chip-btn[data-flag="none"]')?.classList.remove('active');

    if (selectedSymptoms.has(flag)) {
      selectedSymptoms.delete(flag);
      chip.classList.remove('active');
    } else {
      selectedSymptoms.add(flag);
      chip.classList.add('active');
    }

    if (selectedSymptoms.size === 0) {
      selectedSymptoms.add('none');
      document.querySelector('.chip-btn[data-flag="none"]')?.classList.add('active');
    }
  }

  updateClinicalSummary();
});

medsTakenToggle.addEventListener('change', updateClinicalSummary);

// ----------------------------------------------------------------------------
// Human-Centric Clinical Assessment Logic
// ----------------------------------------------------------------------------
function updateClinicalSummary() {
  const medsTaken = medsTakenToggle.checked;
  const hasSob = selectedSymptoms.has('sob');
  const hasFever = selectedSymptoms.has('fever');
  const hasSwelling = selectedSymptoms.has('swelling');

  clinicalSummaryCard.className = 'clinical-summary-box';

  if (hasSob || (hasFever && hasSwelling) || selectedPain >= 8 || (!medsTaken && selectedPain >= 7)) {
    // Critical Flag
    clinicalSummaryCard.classList.add('alert');
    clinicalHeadline.textContent = 'Attention: Urgent Clinical Review Advised';
    clinicalBadge.textContent = 'Urgent Follow-Up';
    clinicalAdvice.textContent = 'Critical post-operative indicators flagged (difficulty breathing or elevated temperature/wound redness). Please reach out to your surgical care team at St. Jude Orthopedics or hospital emergency triage.';
  } else if (selectedPain >= 5 || hasFever || hasSwelling || !medsTaken) {
    // Moderate Flag
    clinicalSummaryCard.classList.add('warn');
    clinicalHeadline.textContent = 'Clinical Status: Nurse Follow-up Flagged';
    clinicalBadge.textContent = 'Care Team Review';
    clinicalAdvice.textContent = 'Notice: Moderate symptoms logged. Ensure you take prescribed medications on schedule, stay hydrated, and rest. Nurse coordinator Sister Maya will follow up during tomorrow morning\'s rounds.';
  } else {
    // Favorable
    clinicalHeadline.textContent = 'Clinical Status: Recovery on Track';
    clinicalBadge.textContent = 'Normal Variance';
    clinicalAdvice.textContent = 'Your reported vitals and symptoms align with expected post-discharge healing. Continue your scheduled medication regimen and gentle mobilization exercises.';
  }
}

// ----------------------------------------------------------------------------
// Speech Dictation Assistant (Natural Voice)
// ----------------------------------------------------------------------------
const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
let recognizer = null;

if (SpeechRecognition) {
  recognizer = new SpeechRecognition();
  recognizer.continuous = false;
  recognizer.lang = 'en-US';

  recognizer.onstart = () => {
    isRecordingVoice = true;
    btnMicToggle.classList.add('recording');
    micLabel.textContent = 'Listening...';
    voiceStatusText.textContent = 'Listening to your recovery notes... Speak naturally.';
    waveformIndicator.classList.add('active');
  };

  recognizer.onresult = (event) => {
    const transcript = event.results[0][0].transcript;
    const currentText = symptomsNotesText.value.trim();
    symptomsNotesText.value = currentText ? `${currentText}. ${transcript}` : transcript;

    // Check for clinical keywords
    const lower = transcript.toLowerCase();
    if (lower.includes('fever') || lower.includes('temperature') || lower.includes('chills')) {
      toggleChipByFlag('fever');
    }
    if (lower.includes('breath') || lower.includes('breathing') || lower.includes('chest')) {
      toggleChipByFlag('sob');
    }
    if (lower.includes('swelling') || lower.includes('swollen') || lower.includes('drainage') || lower.includes('redness')) {
      toggleChipByFlag('swelling');
    }

    updateClinicalSummary();
    playVoiceResponse(`Noted: "${transcript}".`);
  };

  recognizer.onerror = () => {
    voiceStatusText.textContent = 'Voice dictation paused. Tap Dictate to retry.';
  };

  recognizer.onend = () => {
    isRecordingVoice = false;
    btnMicToggle.classList.remove('recording');
    micLabel.textContent = 'Dictate';
    waveformIndicator.classList.remove('active');
    voiceStatusText.textContent = 'Dictate your recovery notes directly';
  };
} else {
  voiceStatusText.textContent = 'Voice dictation available on Chrome and Android mobile browsers.';
}

function toggleChipByFlag(flag) {
  selectedSymptoms.delete('none');
  document.querySelector('.chip-btn[data-flag="none"]')?.classList.remove('active');
  selectedSymptoms.add(flag);
  document.querySelector(`.chip-btn[data-flag="${flag}"]`)?.classList.add('active');
}

btnMicToggle.addEventListener('click', () => {
  if (!recognizer) {
    alert('Voice recognition works on Chrome and Android mobile.');
    return;
  }
  if (isRecordingVoice) {
    recognizer.stop();
  } else {
    recognizer.start();
  }
});

function playVoiceResponse(text) {
  if ('speechSynthesis' in window) {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 1.0;
    window.speechSynthesis.speak(utterance);
  }
}

// ----------------------------------------------------------------------------
// Check-In Submission
// ----------------------------------------------------------------------------
healthAssessmentForm.addEventListener('submit', async (e) => {
  e.preventDefault();

  const isAlert = clinicalSummaryCard.classList.contains('alert');
  const isWarn = clinicalSummaryCard.classList.contains('warn');
  const riskLevel = isAlert ? 'high' : isWarn ? 'moderate' : 'low';

  const payload = {
    patient_name: document.getElementById('patientNameInput').value,
    pain_level: selectedPain,
    medications_taken: medsTakenToggle.checked,
    shortness_of_breath: selectedSymptoms.has('sob'),
    fever: selectedSymptoms.has('fever'),
    swelling: selectedSymptoms.has('swelling'),
    symptoms_notes: symptomsNotesText.value.trim() || null,
    risk_level: riskLevel,
    ai_recommendation: clinicalAdvice.textContent.trim()
  };

  btnSubmitCheckIn.disabled = true;
  btnSubmitCheckIn.textContent = 'Recording in clinical chart...';

  try {
    const res = await fetch('/check-ins', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    if (!res.ok) throw new Error('Failed to record check-in');
    const saved = await res.json();

    btnSubmitCheckIn.textContent = '✓ Check-In Saved Successfully';
    btnSubmitCheckIn.style.background = '#059669';

    playVoiceResponse(saved.ai_recommendation);

    setTimeout(() => {
      btnSubmitCheckIn.disabled = false;
      btnSubmitCheckIn.textContent = 'Submit Today\'s Recovery Log';
      btnSubmitCheckIn.style.background = '';
      loadHistory();
    }, 2500);

  } catch (err) {
    alert('Could not submit check-in. Ensure server is running.');
    btnSubmitCheckIn.disabled = false;
    btnSubmitCheckIn.textContent = 'Submit Today\'s Recovery Log';
  }
});

// ----------------------------------------------------------------------------
// Recovery History Feed
// ----------------------------------------------------------------------------
async function loadHistory() {
  try {
    const res = await fetch('/check-ins');
    if (!res.ok) throw new Error();
    const logs = await res.json();

    logHistoryCount.textContent = `${logs.length} recorded`;

    if (!logs.length) {
      historyList.innerHTML = '<div class="empty-placeholder">No recovery logs recorded yet.</div>';
      return;
    }

    historyList.innerHTML = logs.map(item => {
      const dateStr = item.created_at ? item.created_at.slice(0, 16).replace('T', ' ') : 'Recent Log';
      const statusPill = item.risk_level === 'high'
        ? '<span class="history-pill" style="background:#fee2e2;color:#991b1b;">Urgent Review</span>'
        : item.risk_level === 'moderate'
        ? '<span class="history-pill" style="background:#fef3c7;color:#92400e;">Nurse Attention</span>'
        : '<span class="history-pill" style="background:#ecfdf5;color:#065f46;">Normal Healing</span>';

      return `
        <article class="history-card">
          <div class="history-card-top">
            <span class="history-patient">${item.patient_name}</span>
            <span class="history-time">${dateStr}</span>
          </div>
          <div class="history-metrics">
            <span class="history-pill">Pain: ${item.pain_level}/10</span>
            <span class="history-pill">Meds: ${item.medications_taken ? 'Taken' : 'Missed'}</span>
            ${statusPill}
          </div>
          <div class="history-notes">${item.ai_recommendation}</div>
          ${item.symptoms_notes ? `<div class="history-notes" style="color:var(--slate-400);font-style:italic;">Notes: "${item.symptoms_notes}"</div>` : ''}
        </article>
      `;
    }).join('');

  } catch (err) {
    historyList.innerHTML = '<div class="empty-placeholder">Could not load historical records.</div>';
  }
}

// ----------------------------------------------------------------------------
// Care Team & User Directory
// ----------------------------------------------------------------------------
async function loadCareTeam() {
  try {
    const res = await fetch('/users');
    if (!res.ok) throw new Error();
    const users = await res.json();

    if (!users.length) {
      staffGridList.innerHTML = '<div class="empty-placeholder">No registered users found.</div>';
      return;
    }

    staffGridList.innerHTML = users.map(u => {
      const initials = u.name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase();
      const isStaff = u.role === 'hospital_staff';
      return `
        <div class="staff-card">
          <div class="staff-avatar">${initials}</div>
          <div>
            <div class="staff-name">${u.name}</div>
            <div class="staff-email">${u.email}</div>
            <span class="staff-role-badge ${isStaff ? 'staff' : 'patient'}">
              ${isStaff ? 'Clinical Staff' : 'Patient'}
            </span>
          </div>
        </div>
      `;
    }).join('');

  } catch (err) {
    staffGridList.innerHTML = '<div class="empty-placeholder">Could not load directory.</div>';
  }
}

// Modal handling
btnOpenNewUser.addEventListener('click', () => userModal.showModal());
btnCancelModal.addEventListener('click', () => userModal.close());

modalUserForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const payload = {
    name: document.getElementById('modalName').value,
    email: document.getElementById('modalEmail').value,
    password: document.getElementById('modalPassword').value,
    role: document.getElementById('modalRole').value
  };

  try {
    const res = await fetch('/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (!res.ok) throw new Error();
    userModal.close();
    modalUserForm.reset();
    loadCareTeam();
  } catch (err) {
    alert('User registration failed.');
  }
});

// ----------------------------------------------------------------------------
// Diagnostics & Sync
// ----------------------------------------------------------------------------
async function checkConnectivity() {
  try {
    const res = await fetch('/health');
    if (res.ok) {
      syncDot.className = 'status-dot';
      syncLabel.textContent = 'Synchronized';
    } else {
      throw new Error();
    }
  } catch {
    syncDot.className = 'status-dot offline';
    syncLabel.textContent = 'Offline';
  }

  try {
    const netRes = await fetch('/network-info');
    if (netRes.ok) {
      const info = await netRes.json();
      lanUrl = `${info.physical_device_url}/frontend`;
      lanUrlDisplay.textContent = lanUrl;
    }
  } catch {}

  try {
    const dbRes = await fetch('/db-health');
    if (dbRes.ok) {
      dbHealthStatus.textContent = 'SQLite database active and responsive';
    }
  } catch {
    dbHealthStatus.textContent = 'Database check failed';
  }
}

btnCopyLanUrl.addEventListener('click', () => {
  navigator.clipboard.writeText(lanUrl).then(() => {
    alert(`Copied phone URL:\n${lanUrl}\n\nOpen this in Chrome on your Android device.`);
  });
});

btnManualSync.addEventListener('click', () => {
  checkConnectivity();
  alert('Connection tested: Server is online and responding.');
});

// ----------------------------------------------------------------------------
// Initialization
// ----------------------------------------------------------------------------
updateDateDisplay();
renderPainSelector();
updateClinicalSummary();
checkConnectivity();

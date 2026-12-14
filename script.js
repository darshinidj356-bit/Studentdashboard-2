// Storage Keys
const USERS_KEY = 'edusphere_users';
const SESSION_KEY = 'edusphere_active_session';

// Default empty structure for a newly registered student (no hardcoded dummy records)
function createEmptyStudentData(user) {
  return {
    profile: {
      name: user.name || '',
      roll: user.studentId || '',
      dept: '',
      sem: '',
      dob: '',
      blood: '',
      email: user.email || '',
      phone: '',
      guardian: '',
      guardianPhone: '',
      address: '',
      skills: '',
      bio: ''
    },
    attendance: [],
    timetable: [],
    notes: []
  };
}

// Helper: Show Toast
function showToast(message) {
  const toast = document.getElementById('toast');
  toast.textContent = message;
  toast.classList.remove('hidden');
  clearTimeout(window.toastTimer);
  window.toastTimer = setTimeout(() => {
    toast.classList.add('hidden');
  }, 3000);
}

// Helper: Get All Users & Active User Data
function getUsers() {
  return JSON.parse(localStorage.getItem(USERS_KEY) || '{}');
}

function saveUsers(users) {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

function getActiveStudentId() {
  return localStorage.getItem(SESSION_KEY);
}

function getCurrentUserRecord() {
  const id = getActiveStudentId();
  if (!id) return null;
  const users = getUsers();
  return users[id] || null;
}

function updateCurrentUserData(updatedData) {
  const id = getActiveStudentId();
  if (!id) return;
  const users = getUsers();
  if (users[id]) {
    users[id].data = updatedData;
    saveUsers(users);
  }
}

// Auth Tab Switching
function switchAuthTab(tab) {
  const loginForm = document.getElementById('login-form');
  const regForm = document.getElementById('register-form');
  const tabLogin = document.getElementById('tab-login');
  const tabReg = document.getElementById('tab-register');

  if (tab === 'login') {
    loginForm.classList.remove('hidden');
    regForm.classList.add('hidden');
    tabLogin.classList.add('active');
    tabReg.classList.remove('active');
  } else {
    regForm.classList.remove('hidden');
    loginForm.classList.add('hidden');
    tabReg.classList.add('active');
    tabLogin.classList.remove('active');
  }
}

// Register Handler
function handleRegister(e) {
  e.preventDefault();
  const name = document.getElementById('reg-name').value.trim();
  const studentId = document.getElementById('reg-id').value.trim().toUpperCase();
  const email = document.getElementById('reg-email').value.trim();
  const password = document.getElementById('reg-password').value;

  const users = getUsers();
  if (users[studentId]) {
    showToast('Student ID already exists. Please log in.');
    return;
  }

  users[studentId] = {
    name,
    studentId,
    email,
    password,
    data: createEmptyStudentData({ name, studentId, email })
  };

  saveUsers(users);
  localStorage.setItem(SESSION_KEY, studentId);
  e.target.reset();
  showToast('Account created! Welcome to EduSphere.');
  initPortal();
}

// Login Handler
function handleLogin(e) {
  e.preventDefault();
  const identifier = document.getElementById('login-id').value.trim();
  const password = document.getElementById('login-password').value;
  const users = getUsers();

  const matchedUser = Object.values(users).find(
    (u) =>
      (u.studentId.toLowerCase() === identifier.toLowerCase() ||
        u.email.toLowerCase() === identifier.toLowerCase()) &&
      u.password === password
  );

  if (!matchedUser) {
    showToast('Invalid credentials or account not registered yet.');
    return;
  }

  localStorage.setItem(SESSION_KEY, matchedUser.studentId);
  e.target.reset();
  showToast(`Welcome back, ${matchedUser.name}!`);
  initPortal();
}

// Logout Handler
function handleLogout() {
  localStorage.removeItem(SESSION_KEY);
  document.getElementById('app-shell').classList.add('hidden');
  document.getElementById('auth-view').classList.remove('hidden');
  showToast('Logged out successfully.');
}

// Navigation Between Separate Portal Views
function navigateTo(page) {
  const pages = ['home', 'profile', 'attendance', 'timetable'];
  const titles = {
    home: ['Home Dashboard', 'Overview of your stored academic progress & schedule.'],
    profile: ['Student Profile', 'Update and store your complete personal & academic details.'],
    attendance: ['Attendance Tracker', 'Track subject-wise attendance and stay above 75%.'],
    timetable: ['Class Timetable', 'Organize your weekly lecture and lab schedule.']
  };

  pages.forEach((p) => {
    document.getElementById(`page-${p}`).classList.toggle('hidden', p !== page);
  });

  document.querySelectorAll('.nav-item').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.page === page);
  });

  document.getElementById('page-title').textContent = titles[page][0];
  document.getElementById('page-subtitle').textContent = titles[page][1];

  refreshAllViews();
}

// Save Student Profile
function saveProfile(e) {
  e.preventDefault();
  const user = getCurrentUserRecord();
  if (!user) return;

  user.data.profile = {
    name: document.getElementById('prof-name').value.trim(),
    roll: document.getElementById('prof-roll').value.trim(),
    dept: document.getElementById('prof-dept').value.trim(),
    sem: document.getElementById('prof-sem').value.trim(),
    dob: document.getElementById('prof-dob').value,
    blood: document.getElementById('prof-blood').value,
    email: document.getElementById('prof-email').value.trim(),
    phone: document.getElementById('prof-phone').value.trim(),
    guardian: document.getElementById('prof-guardian').value.trim(),
    guardianPhone: document.getElementById('prof-guardian-phone').value.trim(),
    address: document.getElementById('prof-address').value.trim(),
    skills: document.getElementById('prof-skills').value.trim(),
    bio: document.getElementById('prof-bio').value.trim()
  };

  updateCurrentUserData(user.data);
  refreshAllViews();
  showToast('Student profile saved!');
}

function clearProfileData() {
  if (!confirm('Delete all stored profile details?')) return;
  const user = getCurrentUserRecord();
  if (!user) return;
  user.data.profile = createEmptyStudentData(user).profile;
  updateCurrentUserData(user.data);
  refreshAllViews();
  showToast('Profile details deleted.');
}

// Attendance Operations
function addSubjectAttendance(e) {
  e.preventDefault();
  const subject = document.getElementById('att-subject').value.trim();
  const attended = parseInt(document.getElementById('att-attended').value, 10);
  const total = parseInt(document.getElementById('att-total').value, 10);

  if (attended > total) {
    showToast('Attended classes cannot exceed total classes.');
    return;
  }

  const user = getCurrentUserRecord();
  user.data.attendance.push({
    id: Date.now(),
    subject,
    attended,
    total
  });

  updateCurrentUserData(user.data);
  e.target.reset();
  refreshAllViews();
  showToast(`Added ${subject} to attendance tracker.`);
}

function markClass(id, isPresent) {
  const user = getCurrentUserRecord();
  const item = user.data.attendance.find((s) => s.id === id);
  if (!item) return;

  item.total += 1;
  if (isPresent) item.attended += 1;

  updateCurrentUserData(user.data);
  refreshAllViews();
}

function deleteAttendanceSubject(id) {
  const user = getCurrentUserRecord();
  user.data.attendance = user.data.attendance.filter((s) => s.id !== id);
  updateCurrentUserData(user.data);
  refreshAllViews();
  showToast('Subject removed.');
}

function clearAllAttendance() {
  if (!confirm('Delete all attendance records?')) return;
  const user = getCurrentUserRecord();
  user.data.attendance = [];
  updateCurrentUserData(user.data);
  refreshAllViews();
  showToast('All attendance records deleted.');
}

// Timetable Operations
function addTimetableSlot(e) {
  e.preventDefault();
  const user = getCurrentUserRecord();
  user.data.timetable.push({
    id: Date.now(),
    day: document.getElementById('tt-day').value,
    time: document.getElementById('tt-time').value.trim(),
    subject: document.getElementById('tt-subject').value.trim(),
    room: document.getElementById('tt-room').value.trim(),
    faculty: document.getElementById('tt-faculty').value.trim() || '—'
  });

  updateCurrentUserData(user.data);
  e.target.reset();
  refreshAllViews();
  showToast('Class slot added to timetable!');
}

function deleteTimetableSlot(id) {
  const user = getCurrentUserRecord();
  user.data.timetable = user.data.timetable.filter((slot) => slot.id !== id);
  updateCurrentUserData(user.data);
  refreshAllViews();
  showToast('Timetable slot deleted.');
}

function clearAllTimetable() {
  if (!confirm('Delete your entire timetable?')) return;
  const user = getCurrentUserRecord();
  user.data.timetable = [];
  updateCurrentUserData(user.data);
  refreshAllViews();
  showToast('Timetable cleared.');
}

// Notes / Tasks Operations
function addNote(e) {
  e.preventDefault();
  const input = document.getElementById('note-input');
  const text = input.value.trim();
  if (!text) return;

  const user = getCurrentUserRecord();
  user.data.notes.push({ id: Date.now(), text });
  updateCurrentUserData(user.data);
  input.value = '';
  refreshAllViews();
}

function deleteNote(id) {
  const user = getCurrentUserRecord();
  user.data.notes = user.data.notes.filter((n) => n.id !== id);
  updateCurrentUserData(user.data);
  refreshAllViews();
}

// Reset Everything for Current Student
function resetAllUserData() {
  if (!confirm('Are you sure you want to permanently delete ALL your stored profile, attendance, timetable, and reminder data?')) {
    return;
  }
  const user = getCurrentUserRecord();
  if (!user) return;
  user.data = createEmptyStudentData(user);
  updateCurrentUserData(user.data);
  refreshAllViews();
  showToast('All stored data has been wiped.');
}

// Render Functions
function renderProfile(profile) {
  document.getElementById('prof-name').value = profile.name || '';
  document.getElementById('prof-roll').value = profile.roll || '';
  document.getElementById('prof-dept').value = profile.dept || '';
  document.getElementById('prof-sem').value = profile.sem || '';
  document.getElementById('prof-dob').value = profile.dob || '';
  document.getElementById('prof-blood').value = profile.blood || '';
  document.getElementById('prof-email').value = profile.email || '';
  document.getElementById('prof-phone').value = profile.phone || '';
  document.getElementById('prof-guardian').value = profile.guardian || '';
  document.getElementById('prof-guardian-phone').value = profile.guardianPhone || '';
  document.getElementById('prof-address').value = profile.address || '';
  document.getElementById('prof-skills').value = profile.skills || '';
  document.getElementById('prof-bio').value = profile.bio || '';

  // Update ID Card Preview
  const initials = (profile.name || 'ST')
    .split(' ')
    .map((n) => n[0])
    .join('')
    .substring(0, 2)
    .toUpperCase();

  document.getElementById('id-avatar-initials').textContent = initials || 'ST';
  document.getElementById('card-name').textContent = profile.name || 'Student Name';
  document.getElementById('card-roll').textContent = `Roll No / ID: ${profile.roll || 'Not Set'}`;
  document.getElementById('card-dept').textContent = profile.dept || '—';
  document.getElementById('card-sem').textContent = profile.sem || '—';
  document.getElementById('card-blood').textContent = profile.blood || '—';
  document.getElementById('card-phone').textContent = profile.phone || '—';
  document.getElementById('card-guardian').textContent = profile.guardian || '—';
}

function renderAttendance(attendance) {
  const container = document.getElementById('attendance-list');
  if (!attendance.length) {
    container.innerHTML = '<p class="empty-msg">No attendance records found. Enter your subjects above to track percentages.</p>';
    return;
  }

  container.innerHTML = attendance
    .map((item) => {
      const pct = item.total > 0 ? ((item.attended / item.total) * 100).toFixed(1) : 0;
      const isGood = pct >= 75;
      return `
        <div class="att-card">
          <div class="att-top">
            <div>
              <strong>${item.subject}</strong>
              <div style="font-size:0.84rem; color:#64748b;">Attended: ${item.attended} / ${item.total}</div>
            </div>
            <span class="att-pct ${isGood ? 'pct-good' : 'pct-low'}">${pct}%</span>
          </div>
          <div class="progress-bar">
            <div class="progress-fill" style="width:${Math.min(pct, 100)}%; background:${isGood ? '#16a34a' : '#dc2626'}"></div>
          </div>
          <small style="color:${isGood ? '#16a34a' : '#dc2626'}; font-weight:600;">
            ${isGood ? '✓ Safe (Above 75%)' : '⚠ Low Attendance (Below 75%)'}
          </small>
          <div class="att-actions">
            <button class="btn btn-sm btn-secondary" onclick="markClass(${item.id}, true)">+1 Present</button>
            <button class="btn btn-sm btn-secondary" onclick="markClass(${item.id}, false)">+1 Absent</button>
            <button class="btn btn-sm btn-outline-danger" onclick="deleteAttendanceSubject(${item.id})">Delete</button>
          </div>
        </div>
      `;
    })
    .join('');
}

function renderTimetable() {
  const user = getCurrentUserRecord();
  if (!user) return;
  const filterDay = document.getElementById('tt-filter-day').value;
  const slots = user.data.timetable.filter((s) => filterDay === 'ALL' || s.day === filterDay);

  const container = document.getElementById('timetable-container');
  if (!slots.length) {
    container.innerHTML = '<p class="empty-msg">No classes scheduled for the selected view.</p>';
    return;
  }

  container.innerHTML = `
    <table>
      <thead>
        <tr>
          <th>Day</th>
          <th>Time Slot</th>
          <th>Subject / Lab</th>
          <th>Room</th>
          <th>Faculty</th>
          <th>Action</th>
        </tr>
      </thead>
      <tbody>
        ${slots
          .map(
            (s) => `
          <tr>
            <td><strong>${s.day}</strong></td>
            <td>${s.time}</td>
            <td>${s.subject}</td>
            <td><span class="badge badge-info">${s.room}</span></td>
            <td>${s.faculty}</td>
            <td><button class="btn btn-sm btn-outline-danger" onclick="deleteTimetableSlot(${s.id})">Delete</button></td>
          </tr>
        `
          )
          .join('')}
      </tbody>
    </table>
  `;
}

function renderHomeDashboard(data) {
  // KPI 1: Overall Attendance
  const totalAttended = data.attendance.reduce((sum, s) => sum + s.attended, 0);
  const totalHeld = data.attendance.reduce((sum, s) => sum + s.total, 0);
  const overallPct = totalHeld > 0 ? ((totalAttended / totalHeld) * 100).toFixed(1) : 0;

  document.getElementById('kpi-attendance').textContent = `${overallPct}%`;
  document.getElementById('kpi-attendance-note').textContent =
    totalHeld > 0 ? `${totalAttended} of ${totalHeld} total classes` : 'No subjects added yet';

  // KPI 2 & 3
  document.getElementById('kpi-subjects').textContent = data.attendance.length;
  document.getElementById('kpi-classes').textContent = data.timetable.length;

  // KPI 4: Profile Completion
  const fields = Object.values(data.profile);
  const filled = fields.filter((v) => v && v.trim() !== '').length;
  const completion = Math.round((filled / fields.length) * 100);
  document.getElementById('kpi-profile').textContent = `${completion}%`;

  // Home Profile Summary
  const p = data.profile;
  document.getElementById('home-profile-summary').innerHTML = `
    <div class="summary-item"><span>Full Name</span><strong>${p.name || 'Not Set'}</strong></div>
    <div class="summary-item"><span>Roll / ID</span><strong>${p.roll || 'Not Set'}</strong></div>
    <div class="summary-item"><span>Department</span><strong>${p.dept || 'Not Set'}</strong></div>
    <div class="summary-item"><span>Semester</span><strong>${p.sem || 'Not Set'}</strong></div>
    <div class="summary-item"><span>Email</span><strong>${p.email || 'Not Set'}</strong></div>
    <div class="summary-item"><span>Skills</span><strong>${p.skills || 'Not Set'}</strong></div>
  `;

  // Notes List
  const notesList = document.getElementById('notes-list');
  if (!data.notes.length) {
    notesList.innerHTML = '<li style="color:#64748b;">No reminders added yet.</li>';
  } else {
    notesList.innerHTML = data.notes
      .map(
        (n) => `
      <li>
        <span>${n.text}</span>
        <button class="btn btn-sm btn-outline-danger" onclick="deleteNote(${n.id})">✕</button>
      </li>
    `
      )
      .join('');
  }

  // Home Timetable Preview
  const preview = document.getElementById('home-timetable-preview');
  if (!data.timetable.length) {
    preview.innerHTML = '<p class="empty-msg">No classes added to your timetable yet.</p>';
  } else {
    preview.innerHTML = `
      <table>
        <thead>
          <tr><th>Day</th><th>Time</th><th>Subject</th><th>Room</th></tr>
        </thead>
        <tbody>
          ${data.timetable
            .slice(0, 5)
            .map(
              (t) => `
            <tr>
              <td><strong>${t.day}</strong></td>
              <td>${t.time}</td>
              <td>${t.subject}</td>
              <td>${t.room}</td>
            </tr>
          `
            )
            .join('')}
        </tbody>
      </table>
    `;
  }
}

function refreshAllViews() {
  const user = getCurrentUserRecord();
  if (!user) return;

  document.getElementById('sidebar-user-name').textContent = user.data.profile.name || user.name;
  document.getElementById('sidebar-user-id').textContent = `ID: ${user.studentId}`;

  renderHomeDashboard(user.data);
  renderProfile(user.data.profile);
  renderAttendance(user.data.attendance);
  renderTimetable();
}

// Initialize App on Load
function initPortal() {
  const activeId = getActiveStudentId();
  const user = getCurrentUserRecord();

  document.getElementById('current-date-badge').textContent = new Date().toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });

  if (activeId && user) {
    document.getElementById('auth-view').classList.add('hidden');
    document.getElementById('app-shell').classList.remove('hidden');
    refreshAllViews();
  } else {
    document.getElementById('auth-view').classList.remove('hidden');
    document.getElementById('app-shell').classList.add('hidden');
  }
}

window.addEventListener('DOMContentLoaded', initPortal);

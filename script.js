// public/script.js - CampusDesk dashboard logic
const API = '/api/students';
const DEFAULT_COURSES = ['BBA', 'BCA', 'B.A. English', 'B.Com', 'B.Sc. Physics', 'MBA'];

const state = {
  students: [],
  stats: { total: 0, courses: [], semesters: [] },
  filters: { search: '', course: '', semester: '' },
  editingId: null,
};

const $ = (selector) => document.querySelector(selector);

// Prevents stored text from being read as HTML
const esc = (value) =>
  String(value ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));

const VIEWS = {
  dashboard: { title: 'Dashboard', subtitle: 'Overview of students and course-wise statistics' },
  students: { title: 'Students', subtitle: 'Search, filter and manage student records' },
  register: { title: 'Register Student', subtitle: 'Add a new student to CampusDesk' },
};

// ================= HELPERS =================
function toast(message, type = 'success') {
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.textContent = message;
  $('#toasts').appendChild(el);
  setTimeout(() => el.remove(), 3500);
}

function initials(name) {
  return name.split(' ').slice(0, 2).map((word) => word[0]).join('').toUpperCase();
}

function hasFilters() {
  const { search, course, semester } = state.filters;
  return Boolean(search || course || semester);
}

function buildQuery() {
  const params = new URLSearchParams();
  Object.entries(state.filters).forEach(([key, value]) => {
    if (value) params.set(key, value);
  });
  return params.toString();
}

// Calls the API. Throws an Error whose message is the server's message.
async function api(url, options = {}) {
  const response = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });

  let data = {};
  try {
    data = await response.json();
  } catch {
    data = {};
  }

  if (!response.ok) {
    const text = data.errors ? data.errors.join(' • ') : data.message;
    throw new Error(text || `Request failed (${response.status})`);
  }
  return data;
}

// ================= VIEWS =================
function showView(name) {
  document.querySelectorAll('.view').forEach((view) => {
    view.classList.toggle('active', view.id === `view-${name}`);
  });
  document.querySelectorAll('.nav-item').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.view === name);
  });
  $('#pageTitle').textContent = VIEWS[name].title;
  $('#pageSubtitle').textContent = VIEWS[name].subtitle;
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ================= DATA LOADING =================
async function loadStudents() {
  const query = buildQuery();
  const result = await api(`${API}${query ? `?${query}` : ''}`);
  state.students = result.data;
  renderTable();
}

async function loadStatsAndStudents() {
  try {
    const [stats, list] = await Promise.all([
      api(`${API}/stats/summary`),
      api(`${API}?${buildQuery()}`),
    ]);
    state.stats = stats.data;
    state.students = list.data;
    populateCourseOptions();
    renderDashboard();
    renderTable();
  } catch (err) {
    toast(err.message, 'error');
  }
}

async function loadHealth() {
  try {
    const result = await api('/api/health');
    $('#storageBadge').textContent =
      result.storage === 'mongodb' ? 'Storage: MongoDB' : 'Storage: JSON file';
  } catch {
    $('#storageBadge').textContent = 'Server offline';
  }
}

// ================= RENDERING =================
function renderDashboard() {
  const { total, courses, semesters } = state.stats;

  $('#statTotal').textContent = total;
  $('#statCourses').textContent = courses.length;
  $('#statSemesters').textContent = semesters.length;

  const top = courses.reduce((best, c) => (!best || c.count > best.count ? c : best), null);
  $('#statTop').textContent = top ? top.course : '-';

  $('#courseCards').innerHTML = courses.length
    ? courses
        .map(
          (c) => `
        <div class="course-card">
          <span class="course-name">${esc(c.course)}</span>
          <span class="course-count">${c.count}</span>
          <span class="course-label">student${c.count === 1 ? '' : 's'}</span>
        </div>`
        )
        .join('')
    : '<p class="empty">No students yet.</p>';

  const max = Math.max(1, ...courses.map((c) => c.count));
  $('#courseBars').innerHTML = courses
    .map(
      (c) => `
      <div class="bar-row">
        <span class="bar-label">${esc(c.course)}</span>
        <div class="bar-track"><div class="bar-fill" style="width:${(c.count / max) * 100}%"></div></div>
        <span class="bar-value">${c.count}</span>
      </div>`
    )
    .join('');
}

function populateCourseOptions() {
  const select = $('#courseFilter');
  const courses = state.stats.courses.map((c) => c.course);

  select.innerHTML =
    '<option value="">All courses</option>' +
    courses.map((c) => `<option value="${esc(c)}">${esc(c)}</option>`).join('');

  // Keep the chosen course if it still exists
  select.value = courses.includes(state.filters.course) ? state.filters.course : '';
  state.filters.course = select.value;

  // Suggestions for the registration form's course field
  const suggestions = [...new Set([...DEFAULT_COURSES, ...courses])].sort();
  $('#courseList').innerHTML = suggestions.map((c) => `<option value="${esc(c)}"></option>`).join('');
}

function renderTable() {
  const body = $('#studentTableBody');
  const count = state.students.length;
  $('#resultCount').textContent = `Showing ${count} student${count === 1 ? '' : 's'}`;

  if (count === 0) {
    const message = hasFilters()
      ? 'No students match these filters.'
      : 'No students yet. Register the first one.';
    body.innerHTML = `<tr><td colspan="6" class="empty">${message}</td></tr>`;
    return;
  }

  body.innerHTML = state.students
    .map(
      (s) => `
      <tr>
        <td><code>${esc(s.rollNumber)}</code></td>
        <td>
          <div class="name-cell">
            <span class="avatar">${esc(initials(s.name))}</span>
            <span>${esc(s.name)}</span>
          </div>
        </td>
        <td>${esc(s.course)}</td>
        <td><span class="sem-badge">Sem ${esc(s.semester)}</span></td>
        <td>${esc(s.email)}</td>
        <td class="actions">
          <button class="btn btn-edit btn-sm" data-action="edit" data-id="${esc(s._id)}">Edit</button>
          <button class="btn btn-delete btn-sm" data-action="delete" data-id="${esc(s._id)}">Delete</button>
        </td>
      </tr>`
    )
    .join('');
}

// ================= REGISTER / EDIT FORM =================
function clearFormMessage() {
  const el = $('#formMessage');
  el.hidden = true;
  el.textContent = '';
}

function showFormMessage(text) {
  const el = $('#formMessage');
  el.textContent = text;
  el.hidden = false;
}

function resetForm() {
  $('#studentForm').reset();
  state.editingId = null;
  $('#formTitle').textContent = 'Register New Student';
  $('#submitBtn').textContent = 'Register Student';
  $('#cancelEditBtn').hidden = true;
  clearFormMessage();
}

function openRegister() {
  resetForm();
  showView('register');
}

function openEdit(id) {
  const student = state.students.find((s) => s._id === id);
  if (!student) return;

  resetForm();
  state.editingId = id;
  $('#rollNumber').value = student.rollNumber;
  $('#name').value = student.name;
  $('#course').value = student.course;
  $('#semester').value = String(student.semester);
  $('#email').value = student.email;

  $('#formTitle').textContent = 'Edit Student';
  $('#submitBtn').textContent = 'Update Student';
  $('#cancelEditBtn').hidden = false;
  showView('register');
}

async function handleFormSubmit(event) {
  event.preventDefault();
  clearFormMessage();

  const semesterValue = $('#semester').value;
  const body = {
    rollNumber: $('#rollNumber').value,
    name: $('#name').value,
    course: $('#course').value,
    semester: semesterValue === '' ? '' : Number(semesterValue),
    email: $('#email').value,
  };

  const button = $('#submitBtn');
  const editing = Boolean(state.editingId);
  button.disabled = true;

  try {
    await api(editing ? `${API}/${state.editingId}` : API, {
      method: editing ? 'PUT' : 'POST',
      body: JSON.stringify(body),
    });

    toast(editing ? 'Student updated successfully' : 'Student registered successfully');
    resetForm();
    await loadStatsAndStudents();
    showView('students');
  } catch (err) {
    showFormMessage(err.message);
  } finally {
    button.disabled = false;
  }
}

// ================= TABLE ACTIONS =================
async function deleteStudent(id) {
  const student = state.students.find((s) => s._id === id);
  const label = student ? student.name : 'this student';

  if (!confirm(`Delete ${label}? This cannot be undone.`)) return;

  try {
    await api(`${API}/${id}`, { method: 'DELETE' });
    toast('Student deleted successfully');
    await loadStatsAndStudents();
  } catch (err) {
    toast(err.message, 'error');
  }
}

// ================= EVENTS =================
function bindEvents() {
  // Sidebar navigation
  document.querySelectorAll('.nav-item').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const view = btn.dataset.view;
      if (view === 'register') return openRegister();
      showView(view);
      if (view === 'students') await loadStudents().catch((err) => toast(err.message, 'error'));
    });
  });

  $('#newStudentBtn').addEventListener('click', openRegister);
  $('#studentForm').addEventListener('submit', handleFormSubmit);
  $('#cancelEditBtn').addEventListener('click', () => {
    resetForm();
    showView('students');
  });

  // Search with a short delay so the server is not called on every key press
  let searchTimer;
  $('#searchInput').addEventListener('input', (event) => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
      state.filters.search = event.target.value.trim();
      loadStudents().catch((err) => toast(err.message, 'error'));
    }, 300);
  });

  $('#courseFilter').addEventListener('change', (event) => {
    state.filters.course = event.target.value;
    loadStudents().catch((err) => toast(err.message, 'error'));
  });

  $('#semesterFilter').addEventListener('change', (event) => {
    state.filters.semester = event.target.value;
    loadStudents().catch((err) => toast(err.message, 'error'));
  });

  $('#clearFiltersBtn').addEventListener('click', () => {
    state.filters = { search: '', course: '', semester: '' };
    $('#searchInput').value = '';
    $('#courseFilter').value = '';
    $('#semesterFilter').value = '';
    loadStudents().catch((err) => toast(err.message, 'error'));
  });

  // Edit and delete buttons (event delegation)
  $('#studentTableBody').addEventListener('click', (event) => {
    const button = event.target.closest('button[data-action]');
    if (!button) return;

    const { action, id } = button.dataset;
    if (action === 'edit') openEdit(id);
    if (action === 'delete') deleteStudent(id);
  });
}

// ================= START =================
bindEvents();
showView('dashboard');
loadHealth();
loadStatsAndStudents();
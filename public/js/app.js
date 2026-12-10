/* ==========================================================================
   BIT-CT2B Class Manager — frontend
   ========================================================================== */
const API_BASE = (window.CLASSROOM_API_BASE || '').replace(/\/+$/, '');
const appMain = document.getElementById('appMain');
const modalRoot = document.getElementById('modalRoot');
const toastRoot = document.getElementById('toastRoot');
const pageTitle = document.getElementById('pageTitle');
const pageSubtitle = document.getElementById('pageSubtitle');
const todayLabel = document.getElementById('todayLabel');

const VIEWS = {
    dashboard: { title: 'Dashboard', subtitle: 'Today at a glance' },
    schedule: { title: 'Class Schedule', subtitle: 'Weekly timetable' },
    students: { title: 'Students', subtitle: 'The class roll' },
    subjects: { title: 'Subjects', subtitle: 'Subjects and instructors' },
    attendance: { title: 'Attendance', subtitle: 'Daily attendance and summaries' },
    recitation: { title: 'Recitation', subtitle: 'Points for participation' },
    assessments: { title: 'Assessments', subtitle: 'Quizzes, exams and activities' },
    scores: { title: 'Scores', subtitle: 'Scores by student and subject' },
    funds: { title: 'Class Funds', subtitle: 'Contributions and expenses' }
};

const ICONS = {
    students: '<svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.2"/><path d="M3.5 20c.6-3.2 2.8-5 5.5-5s4.9 1.8 5.5 5"/><path d="M16 4.5a3 3 0 0 1 0 6M17.5 15.2c1.8.6 2.9 2.3 3.2 4.8"/></svg>',
    subjects: '<svg viewBox="0 0 24 24"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21.5z"/><path d="M4 18.5A2.5 2.5 0 0 1 6.5 16H20"/></svg>',
    assessments: '<svg viewBox="0 0 24 24"><path d="M7 3h10a2 2 0 0 1 2 2v16l-7-3-7 3V5a2 2 0 0 1 2-2z"/><path d="M9 8h6M9 12h6"/></svg>',
    funds: '<svg viewBox="0 0 24 24"><rect x="3" y="6" width="18" height="14" rx="2.5"/><path d="M3 10h18"/><circle cx="17" cy="15.5" r="1.2"/><path d="M6 6V5a2 2 0 0 1 2-2h9"/></svg>',
    star: '<svg viewBox="0 0 24 24"><path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/></svg>',
    calendar: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16" rx="2.5"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>',
    check: '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="17" rx="2.5"/><path d="M8 12.5l2.4 2.5L16.5 9"/></svg>',
    wallet: '<svg viewBox="0 0 24 24"><rect x="3" y="6" width="18" height="14" rx="2.5"/><path d="M3 10h18"/><circle cx="17" cy="15.5" r="1.2"/></svg>',
    empty: '<svg viewBox="0 0 24 24"><path d="M4 13l2.5-7h11L20 13v5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z"/><path d="M4 13h5l1.2 2h3.6L15 13h5"/></svg>',
    pencil: '<svg viewBox="0 0 24 24"><path d="M4 20h4l10-10-4-4L4 16z"/><path d="M13.5 6.5l4 4"/></svg>',
    trash: '<svg viewBox="0 0 24 24"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/><path d="M10 11v5M14 11v5"/></svg>',
    plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
    search: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>'
};

const state = {
    user: null,
    students: [],
    subjects: [],
    view: 'dashboard',
    attendance: { subjectId: null, date: todayISO() },
    recitationSubjectId: null,
    assessmentSubjectId: null,
    scoreSubjectId: null
};

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
function todayISO() {
    const d = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function esc(value) {
    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function cap(value) {
    return value ? value.charAt(0).toUpperCase() + value.slice(1) : '';
}

function initials(name) {
    const parts = String(name || '').trim().split(/\s+/);
    return ((parts[0]?.[0] || '') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
}

function fmtDate(iso, short = false) {
    if (!iso) return '—';
    const date = new Date(`${iso}T00:00:00`);
    if (Number.isNaN(date.getTime())) return iso;
    return date.toLocaleDateString('en-PH', short
        ? { month: 'short', day: 'numeric' }
        : { month: 'short', day: 'numeric', year: 'numeric' });
}

function fmtTime(time) {
    if (!time) return '';
    const [h, m] = time.split(':').map(Number);
    const hour = h % 12 || 12;
    return `${hour}:${String(m).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`;
}

function fmtMoney(amount) {
    return new Intl.NumberFormat('en-PH', {
        style: 'currency',
        currency: 'PHP',
        minimumFractionDigits: 2
    }).format(Number(amount) || 0);
}

function pctPill(pct) {
    if (pct === null || pct === undefined) return '<span class="pct none">—</span>';
    const cls = pct >= 80 ? 'good' : pct >= 70 ? 'warn' : 'bad';
    return `<span class="pct ${cls}">${pct}%</span>`;
}

async function api(path, options = {}) {
    const config = { credentials: 'include', ...options };
    if (options.body !== undefined) {
        config.headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
        config.body = JSON.stringify(options.body);
    }
    const res = await fetch(`${API_BASE}/api${path}`, config);
    if (res.status === 401) {
        window.location.href = 'index.html?manual=1';
        throw new Error('Please sign in again.');
    }
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'Something went wrong.');
    return data;
}

function toast(message, type = 'ok') {
    const el = document.createElement('div');
    el.className = `toast${type === 'error' ? ' error' : ''}`;
    el.textContent = message;
    toastRoot.appendChild(el);
    setTimeout(() => {
        el.style.transition = 'opacity .25s';
        el.style.opacity = '0';
        setTimeout(() => el.remove(), 250);
    }, 3200);
}

function emptyState(title, message, gotoView, gotoLabel) {
    return `<div class="empty">
        ${ICONS.empty}
        <strong>${esc(title)}</strong>
        <span>${esc(message)}</span>
        ${gotoView ? `<button class="btn sm" data-goto="${gotoView}">${esc(gotoLabel || 'Open')}</button>` : ''}
    </div>`;
}

function statCard(icon, tone, label, value, hint) {
    return `<div class="stat-card">
        <div class="stat-icon ${tone}">${icon}</div>
        <div class="stat-info">
            <div class="stat-label">${label}</div>
            <div class="stat-value">${value}</div>
            <div class="stat-hint">${hint}</div>
        </div>
    </div>`;
}

function openModal({ title, body, submitLabel = 'Save', wide = false, onSubmit }) {
    modalRoot.innerHTML = `
        <div class="modal-backdrop">
            <form class="modal ${wide ? 'wide' : ''}">
                <div class="modal-head">
                    <h2>${esc(title)}</h2>
                    <button type="button" class="icon-btn" data-close aria-label="Close">
                        <svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>
                    </button>
                </div>
                <div class="modal-body">${body}</div>
                <div class="modal-foot">
                    <p class="form-error" data-error style="margin:0;margin-right:auto"></p>
                    <button type="button" class="btn ghost" data-close>Cancel</button>
                    <button type="submit" class="btn primary">${esc(submitLabel)}</button>
                </div>
            </form>
        </div>`;

    const backdrop = modalRoot.querySelector('.modal-backdrop');
    const form = modalRoot.querySelector('form');
    const errorEl = form.querySelector('[data-error]');
    const submitBtn = form.querySelector('button[type="submit"]');

    function close() {
        modalRoot.innerHTML = '';
        document.removeEventListener('keydown', onKey);
    }

    function onKey(event) {
        if (event.key === 'Escape') close();
    }

    document.addEventListener('keydown', onKey);
    backdrop.addEventListener('click', (event) => {
        if (event.target === backdrop) close();
    });
    form.querySelectorAll('[data-close]').forEach((btn) => btn.addEventListener('click', close));

    form.addEventListener('submit', async (event) => {
        event.preventDefault();
        errorEl.textContent = '';
        submitBtn.disabled = true;
        const label = submitBtn.textContent;
        submitBtn.textContent = 'Saving…';
        try {
            const result = await onSubmit(new FormData(form), form);
            if (result !== false) close();
        } catch (err) {
            errorEl.textContent = err.message;
            submitBtn.disabled = false;
            submitBtn.textContent = label;
        }
    });

    const first = form.querySelector('input, select, textarea');
    if (first) setTimeout(() => first.focus(), 40);
    return { close, form };
}

function subjectOptions(selectedId) {
    if (!state.subjects.length) return '<option value="">No subjects yet</option>';
    return state.subjects
        .map((s) => `<option value="${s.id}" ${s.id === selectedId ? 'selected' : ''}>${esc(subjectLabel(s))}</option>`)
        .join('');
}

function subjectLabel(subject) {
    return subject.code === subject.name ? subject.name : `${subject.code} · ${subject.name}`;
}

function slotMeta(slot) {
    return [slot.code === slot.subject_name ? '' : slot.code, slot.room].filter(Boolean).join(' · ');
}

function ensureSubject(id) {
    if (state.subjects.some((s) => s.id === id)) return id;
    return state.subjects[0]?.id ?? null;
}

async function refreshBasics() {
    const [students, subjects] = await Promise.all([api('/students'), api('/subjects')]);
    state.students = students.students;
    state.subjects = subjects.subjects;
}

function navigate(view) {
    if (!VIEWS[view]) view = 'dashboard';
    state.view = view;
    document.querySelectorAll('.nav-item').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.view === view);
    });
    pageTitle.textContent = VIEWS[view].title;
    pageSubtitle.textContent = VIEWS[view].subtitle;
    appMain.scrollTop = 0;
    window.scrollTo({ top: 0 });
    appMain.innerHTML = `<div class="card">${emptyState('Loading…', 'Fetching the latest records.')}</div>`;
    renderers[view]().catch((err) => {
        appMain.innerHTML = `<div class="card">${emptyState('Unable to load this page', err.message)}</div>`;
    });
}

// ---------------------------------------------------------------------------
// Dashboard
// ---------------------------------------------------------------------------
async function renderDashboard() {
    const data = await api('/dashboard');
    const rate = data.attendanceRate;
    const totals = data.subjectAttendance.reduce(
        (acc, s) => ({ attended: acc.attended + s.attended, total: acc.total + s.total }),
        { attended: 0, total: 0 }
    );

    const scheduleHtml = data.todaySchedule.length
        ? `<div class="list">${data.todaySchedule
            .map(
                (slot) => `<div class="list-item">
                    <span class="dot" style="background:${esc(slot.color)}"></span>
                    <div class="list-main">
                        <strong>${esc(slot.subject_name)}</strong>
                        <small>${esc(slotMeta(slot))}</small>
                    </div>
                    <div class="list-side">
                        <strong>${fmtTime(slot.start_time)}</strong>
                        <small>to ${fmtTime(slot.end_time)}</small>
                    </div>
                </div>`
            )
            .join('')}</div>`
        : emptyState(
            data.today === 'Saturday' || data.today === 'Sunday' ? 'It’s the weekend' : 'No classes today',
            'Enjoy the break — your next class will show up here.'
        );

    const attendanceHtml = data.subjectAttendance.length
        ? `<div style="display:flex;align-items:baseline;gap:10px;margin-bottom:8px">
                <span style="font-size:36px;font-weight:800;letter-spacing:-0.03em">${rate === null ? '—' : `${rate}%`}</span>
                <span class="badge neutral">${totals.attended} of ${totals.total} check-ins</span>
           </div>
           <div class="progress ${rate >= 90 ? 'green' : rate >= 75 ? 'amber' : 'red'}">
                <span style="width:${rate || 0}%"></span>
           </div>
           <div style="margin-top:18px">
                ${data.subjectAttendance
                    .map(
                        (s) => `<div class="progress-row">
                            <div class="progress-top">
                                <strong>${esc(s.code)}</strong>
                                <span>${s.rate === null ? 'No records' : `${s.rate}%`}</span>
                            </div>
                            <div class="progress ${s.rate >= 90 ? 'green' : s.rate >= 75 ? 'amber' : 'red'}">
                                <span style="width:${s.rate || 0}%"></span>
                            </div>
                        </div>`
                    )
                    .join('')}
           </div>`
        : emptyState('No attendance yet', 'Start recording attendance to see class rates here.');

    const recitationHtml = data.recentRecitations.length
        ? `<div class="list">${data.recentRecitations
            .map(
                (r) => `<div class="list-item">
                    <span class="avatar">${esc(initials(r.student_name))}</span>
                    <div class="list-main">
                        <strong>${esc(r.student_name)}</strong>
                        <small>${esc(r.code)} · ${esc(r.note || 'Recitation')}</small>
                    </div>
                    <div class="list-side">
                        <strong style="color:var(--primary-dark)">+${r.points}</strong>
                        <small>${fmtDate(r.date, true)}</small>
                    </div>
                </div>`
            )
            .join('')}</div>`
        : emptyState('No recitation points yet', 'Award points from the Recitation page.');

    const funds = data.funds;
    const fundsHtml = `<div class="list">
            <div class="list-item">
                <div class="list-main"><strong>Collected</strong><small>Contributions from students</small></div>
                <div class="list-side"><strong style="color:var(--green)">${fmtMoney(funds.contributions)}</strong></div>
            </div>
            <div class="list-item">
                <div class="list-main"><strong>Spent</strong><small>Class expenses</small></div>
                <div class="list-side"><strong style="color:var(--red)">−${fmtMoney(funds.expenses)}</strong></div>
            </div>
            <div class="list-item">
                <div class="list-main"><strong>Balance</strong><small>Available class funds</small></div>
                <div class="list-side"><strong style="font-size:17px;color:${funds.balance >= 0 ? 'var(--green)' : 'var(--red)'}">${fmtMoney(funds.balance)}</strong></div>
            </div>
        </div>
        <button class="btn sm" data-goto="funds" style="margin-top:16px">Open class funds</button>`;

    appMain.innerHTML = `
        <div class="stat-grid">
            ${statCard(ICONS.students, '', 'Students', data.stats.students, 'Enrolled this class')}
            ${statCard(ICONS.subjects, 'blue', 'Subjects', data.stats.subjects, 'In the weekly schedule')}
            ${statCard(ICONS.assessments, 'amber', 'Assessments', data.stats.assessments, 'Quizzes, exams & activities')}
            ${statCard(ICONS.wallet, 'green', 'Fund balance', fmtMoney(funds.balance), 'Contributions minus expenses')}
        </div>

        <div class="grid-2">
            <section class="card">
                <div class="card-head">
                    <div>
                        <div class="card-title">Today’s schedule</div>
                        <div class="card-sub">${esc(data.today)}, ${fmtDate(todayISO())}</div>
                    </div>
                    <span class="badge neutral">${data.todaySchedule.length} ${data.todaySchedule.length === 1 ? 'class' : 'classes'}</span>
                </div>
                <div class="card-body">${scheduleHtml}</div>
            </section>

            <section class="card">
                <div class="card-head">
                    <div>
                        <div class="card-title">Attendance rate</div>
                        <div class="card-sub">Across all recorded sessions</div>
                    </div>
                    ${pctPill(rate)}
                </div>
                <div class="card-body">${attendanceHtml}</div>
            </section>
        </div>

        <div class="grid-2" style="margin-top:18px">
            <section class="card">
                <div class="card-head">
                    <div>
                        <div class="card-title">Recent recitation</div>
                        <div class="card-sub">Latest points awarded</div>
                    </div>
                    <button class="btn sm" data-goto="recitation">Award points</button>
                </div>
                <div class="card-body">${recitationHtml}</div>
            </section>

            <section class="card">
                <div class="card-head">
                    <div>
                        <div class="card-title">Class funds</div>
                        <div class="card-sub">Current financial snapshot</div>
                    </div>
                </div>
                <div class="card-body">${fundsHtml}</div>
            </section>
        </div>`;
}

// ---------------------------------------------------------------------------
// Schedule
// ---------------------------------------------------------------------------
async function renderSchedule() {
    const { slots } = await api('/schedule');
    const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
    if (slots.some((s) => s.day === 'Saturday')) days.push('Saturday');

    const dayColumns = days
        .map((day) => {
            const daySlots = slots.filter((s) => s.day === day);
            return `<div class="day-col">
                <div class="day-head">
                    <span>${day}</span>
                    <small>${daySlots.length} ${daySlots.length === 1 ? 'class' : 'classes'}</small>
                </div>
                <div class="day-body">
                    ${daySlots.length
                        ? daySlots
                            .map(
                                (slot) => `<div class="slot" style="border-left-color:${esc(slot.color)}">
                                    <button class="slot-delete" data-delete-slot="${slot.id}" title="Remove class">
                                        <svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>
                                    </button>
                                    <div class="slot-time">${fmtTime(slot.start_time)} – ${fmtTime(slot.end_time)}</div>
                                    <div class="slot-name">${esc(slot.subject_name)}</div>
                                    ${slotMeta(slot) ? `<div class="slot-meta">${esc(slotMeta(slot))}</div>` : ''}
                                </div>`
                            )
                            .join('')
                        : '<div class="day-empty">No classes</div>'}
                </div>
            </div>`;
        })
        .join('');

    appMain.innerHTML = `
        <div class="view-head">
            <div>
                <h2>Weekly timetable</h2>
                <p>Click a class’s × button to remove it from the schedule.</p>
            </div>
            <div class="view-actions">
                <button class="btn primary" id="addSlotBtn">${ICONS.plus} Add class</button>
            </div>
        </div>
        ${slots.length
            ? `<div class="week-grid ${days.length === 6 ? 'six-days' : ''}">${dayColumns}</div>`
            : `<div class="card">${emptyState('No classes scheduled', 'Add your first class to build the weekly timetable.', null)}</div>`}`;

    document.getElementById('addSlotBtn').addEventListener('click', openSlotModal);

    appMain.querySelectorAll('[data-delete-slot]').forEach((btn) => {
        btn.addEventListener('click', async () => {
            if (!window.confirm('Remove this class from the schedule?')) return;
            try {
                await api(`/schedule/${btn.dataset.deleteSlot}`, { method: 'DELETE' });
                toast('Class removed from the schedule.');
                renderSchedule();
            } catch (err) {
                toast(err.message, 'error');
            }
        });
    });
}

function openSlotModal() {
    if (!state.subjects.length) {
        toast('Add a subject first.', 'error');
        location.hash = 'subjects';
        return;
    }
    openModal({
        title: 'Add class to schedule',
        submitLabel: 'Add class',
        body: `
            <label class="field">
                <span>Subject</span>
                <select name="subject_id" required>${subjectOptions()}</select>
            </label>
            <div class="field-row">
                <label class="field">
                    <span>Day</span>
                    <select name="day" required>
                        <option>Monday</option><option>Tuesday</option><option>Wednesday</option>
                        <option>Thursday</option><option>Friday</option><option>Saturday</option>
                    </select>
                </label>
                <label class="field">
                    <span>Room</span>
                    <input name="room" placeholder="Room 201">
                </label>
            </div>
            <div class="field-row">
                <label class="field">
                    <span>Start time</span>
                    <input type="time" name="start_time" value="08:00" required>
                </label>
                <label class="field">
                    <span>End time</span>
                    <input type="time" name="end_time" value="09:00" required>
                </label>
            </div>`,
        onSubmit: async (fd) => {
            await api('/schedule', {
                method: 'POST',
                body: {
                    subject_id: Number(fd.get('subject_id')),
                    day: fd.get('day'),
                    start_time: fd.get('start_time'),
                    end_time: fd.get('end_time'),
                    room: fd.get('room')
                }
            });
            toast('Class added to the schedule.');
            renderSchedule();
        }
    });
}

// ---------------------------------------------------------------------------
// Students
// ---------------------------------------------------------------------------
async function renderStudents() {
    const showEmpty = !state.students.length;
    appMain.innerHTML = `
        <div class="view-head">
            <div>
                <h2>Class list</h2>
                <p>${state.students.length} student${state.students.length === 1 ? '' : 's'} enrolled</p>
            </div>
            <div class="view-actions">
                <button class="btn primary" id="addStudentBtn">${ICONS.plus} Add student</button>
            </div>
        </div>
        ${showEmpty
            ? `<div class="card">${emptyState('No students yet', 'Add your students so you can track attendance, recitation and scores.', null)}</div>`
            : `<div class="card">
                <div class="toolbar">
                    <div class="search-box">
                        ${ICONS.search}
                        <input type="search" id="studentSearch" placeholder="Search students…">
                    </div>
                </div>
                <div class="table-wrap">
                    <table class="table">
                        <thead><tr><th>Student</th><th>Student no.</th><th>Email</th><th style="text-align:right">Actions</th></tr></thead>
                        <tbody>
                            ${state.students
                                .map(
                                    (s) => `<tr data-search="${esc(`${s.name} ${s.student_no || ''} ${s.email || ''}`.toLowerCase())}">
                                        <td>
                                            <div class="cell-person">
                                                <span class="avatar">${esc(initials(s.name))}</span>
                                                <strong>${esc(s.name)}</strong>
                                            </div>
                                        </td>
                                        <td class="num">${esc(s.student_no || '—')}</td>
                                        <td class="muted">${esc(s.email || '—')}</td>
                                        <td>
                                            <div class="row-actions">
                                                <button class="icon-btn" data-edit-student="${s.id}" title="Edit">${ICONS.pencil}</button>
                                                <button class="icon-btn danger" data-delete-student="${s.id}" title="Delete">${ICONS.trash}</button>
                                            </div>
                                        </td>
                                    </tr>`
                                )
                                .join('')}
                        </tbody>
                    </table>
                </div>
            </div>`}`;

    document.getElementById('addStudentBtn').addEventListener('click', () => openStudentModal());

    const search = document.getElementById('studentSearch');
    if (search) {
        search.addEventListener('input', () => {
            const q = search.value.trim().toLowerCase();
            appMain.querySelectorAll('tbody tr[data-search]').forEach((row) => {
                row.style.display = row.dataset.search.includes(q) ? '' : 'none';
            });
        });
    }

    appMain.querySelectorAll('[data-edit-student]').forEach((btn) => {
        btn.addEventListener('click', () => {
            const student = state.students.find((s) => s.id === Number(btn.dataset.editStudent));
            if (student) openStudentModal(student);
        });
    });

    appMain.querySelectorAll('[data-delete-student]').forEach((btn) => {
        btn.addEventListener('click', async () => {
            const student = state.students.find((s) => s.id === Number(btn.dataset.deleteStudent));
            if (!student) return;
            if (!window.confirm(`Remove ${student.name}? Their attendance, scores and recitation records will also be removed.`)) return;
            try {
                await api(`/students/${student.id}`, { method: 'DELETE' });
                await refreshBasics();
                toast('Student removed.');
                renderStudents();
            } catch (err) {
                toast(err.message, 'error');
            }
        });
    });
}

function openStudentModal(student = null) {
    openModal({
        title: student ? 'Edit student' : 'Add student',
        submitLabel: student ? 'Save changes' : 'Add student',
        body: `
            <label class="field">
                <span>Full name</span>
                <input name="name" value="${esc(student?.name || '')}" placeholder="e.g. Alyssa Ramos" required>
            </label>
            <div class="field-row">
                <label class="field">
                    <span>Student number</span>
                    <input name="student_no" value="${esc(student?.student_no || '')}" placeholder="2026-0011">
                </label>
                <label class="field">
                    <span>Email</span>
                    <input type="email" name="email" value="${esc(student?.email || '')}" placeholder="student@school.edu">
                </label>
            </div>`,
        onSubmit: async (fd) => {
            const body = {
                name: fd.get('name'),
                student_no: fd.get('student_no'),
                email: fd.get('email')
            };
            await api(student ? `/students/${student.id}` : '/students', {
                method: student ? 'PUT' : 'POST',
                body
            });
            await refreshBasics();
            toast(student ? 'Student updated.' : 'Student added.');
            renderStudents();
        }
    });
}

// ---------------------------------------------------------------------------
// Subjects
// ---------------------------------------------------------------------------
async function renderSubjects() {
    const [subjectData, scheduleData] = await Promise.all([api('/subjects'), api('/schedule')]);
    state.subjects = subjectData.subjects;
    const slots = scheduleData.slots;

    appMain.innerHTML = `
        <div class="view-head">
            <div>
                <h2>Subject list</h2>
                <p>${state.subjects.length} subject${state.subjects.length === 1 ? '' : 's'} this term</p>
            </div>
            <div class="view-actions">
                <button class="btn primary" id="addSubjectBtn">${ICONS.plus} Add subject</button>
            </div>
        </div>
        ${state.subjects.length
            ? `<div class="subject-grid">
                ${state.subjects
                    .map((s) => {
                        const count = slots.filter((slot) => slot.subject_id === s.id).length;
                        return `<div class="subject-card" style="--subject-color:${esc(s.color)}">
                            <div class="subject-card-head">
                                ${s.code === s.name ? '<span></span>' : `<span class="subject-code">${esc(s.code)}</span>`}
                                <div class="row-actions">
                                    <button class="icon-btn" data-edit-subject="${s.id}" title="Edit">${ICONS.pencil}</button>
                                    <button class="icon-btn danger" data-delete-subject="${s.id}" title="Delete">${ICONS.trash}</button>
                                </div>
                            </div>
                            <h3>${esc(s.name)}</h3>
                            <p>${esc(s.instructor || 'No instructor assigned')}</p>
                            <div class="subject-card-foot">
                                <span>${ICONS.calendar} ${count} class${count === 1 ? '' : 'es'} / week</span>
                            </div>
                        </div>`;
                    })
                    .join('')}
              </div>`
            : `<div class="card">${emptyState('No subjects yet', 'Add the subjects you teach to start scheduling classes.', null)}</div>`}`;

    document.getElementById('addSubjectBtn').addEventListener('click', () => openSubjectModal());

    appMain.querySelectorAll('[data-edit-subject]').forEach((btn) => {
        btn.addEventListener('click', () => {
            const subject = state.subjects.find((s) => s.id === Number(btn.dataset.editSubject));
            if (subject) openSubjectModal(subject);
        });
    });

    appMain.querySelectorAll('[data-delete-subject]').forEach((btn) => {
        btn.addEventListener('click', async () => {
            const subject = state.subjects.find((s) => s.id === Number(btn.dataset.deleteSubject));
            if (!subject) return;
            if (!window.confirm(`Delete ${subject.name}? Its schedule, attendance, assessments and scores will also be deleted.`)) return;
            try {
                await api(`/subjects/${subject.id}`, { method: 'DELETE' });
                await refreshBasics();
                toast('Subject deleted.');
                renderSubjects();
            } catch (err) {
                toast(err.message, 'error');
            }
        });
    });
}

function openSubjectModal(subject = null) {
    openModal({
        title: subject ? 'Edit subject' : 'Add subject',
        submitLabel: subject ? 'Save changes' : 'Add subject',
        body: `
            <div class="field-row">
                <label class="field">
                    <span>Subject code</span>
                    <input name="code" value="${esc(subject?.code || '')}" placeholder="e.g. MATH10" required>
                </label>
                <label class="field">
                    <span>Color</span>
                    <input type="color" name="color" value="${esc(subject?.color || '#4b6b63')}" style="height:42px;padding:4px">
                </label>
            </div>
            <label class="field">
                <span>Subject name</span>
                <input name="name" value="${esc(subject?.name || '')}" placeholder="e.g. Mathematics 10" required>
            </label>
            <label class="field">
                <span>Instructor</span>
                <input name="instructor" value="${esc(subject?.instructor || '')}" placeholder="e.g. Mrs. Cruz">
            </label>`,
        onSubmit: async (fd) => {
            const body = {
                code: fd.get('code'),
                name: fd.get('name'),
                instructor: fd.get('instructor'),
                color: fd.get('color')
            };
            await api(subject ? `/subjects/${subject.id}` : '/subjects', {
                method: subject ? 'PUT' : 'POST',
                body
            });
            await refreshBasics();
            toast(subject ? 'Subject updated.' : 'Subject added.');
            renderSubjects();
        }
    });
}

// ---------------------------------------------------------------------------
// Attendance
// ---------------------------------------------------------------------------
async function renderAttendance() {
    const subjectId = (state.attendance.subjectId = ensureSubject(state.attendance.subjectId));

    const toolbar = `
        <div class="card">
            <div class="toolbar">
                <label class="field">
                    <span>Subject</span>
                    <select id="attSubject">${subjectOptions(subjectId)}</select>
                </label>
                <label class="field">
                    <span>Date</span>
                    <input type="date" id="attDate" value="${esc(state.attendance.date)}">
                </label>
            </div>
        </div>`;

    if (!subjectId) {
        appMain.innerHTML = `
            <div class="view-head"><div><h2>Daily attendance</h2><p>Select a subject to record attendance.</p></div></div>
            ${toolbar}
            <div class="card" style="margin-top:18px">${emptyState('No subjects yet', 'Add a subject first, then you can record attendance.', 'subjects', 'Add a subject')}</div>`;
        wireAttendanceToolbar();
        return;
    }

    if (!state.students.length) {
        appMain.innerHTML = `
            <div class="view-head"><div><h2>Daily attendance</h2><p>Select a subject to record attendance.</p></div></div>
            ${toolbar}
            <div class="card" style="margin-top:18px">${emptyState('No students yet', 'Add students to your class list before recording attendance.', 'students', 'Add students')}</div>`;
        wireAttendanceToolbar();
        return;
    }

    const [attendance, summary] = await Promise.all([
        api(`/attendance?subject_id=${subjectId}&date=${encodeURIComponent(state.attendance.date)}`),
        api(`/attendance/summary?subject_id=${subjectId}`)
    ]);

    const subject = state.subjects.find((s) => s.id === subjectId);
    const statuses = ['present', 'late', 'absent', 'excused'];

    appMain.innerHTML = `
        <div class="view-head">
            <div>
                <h2>Daily attendance</h2>
                <p>${esc(subject.name)} · ${fmtDate(state.attendance.date)}</p>
            </div>
        </div>
        ${toolbar}

        <form id="attendanceForm" style="margin-top:18px">
            <div class="card">
                <div class="table-wrap">
                    <table class="table">
                        <thead><tr><th>Student</th><th>Status</th></tr></thead>
                        <tbody>
                            ${attendance.students
                                .map(
                                    (s) => `<tr>
                                        <td>
                                            <div class="cell-person">
                                                <span class="avatar">${esc(initials(s.name))}</span>
                                                <strong>${esc(s.name)}</strong>
                                            </div>
                                        </td>
                                        <td>
                                            <div class="seg" data-student="${s.id}">
                                                ${statuses
                                                    .map(
                                                        (status) => `<button type="button" data-status="${status}" class="${s.status === status ? 'active' : ''}">${cap(status)}</button>`
                                                    )
                                                    .join('')}
                                            </div>
                                        </td>
                                    </tr>`
                                )
                                .join('')}
                        </tbody>
                    </table>
                </div>
                <div class="attendance-foot">
                    <span class="hint">New days default to present — adjust anyone who was late or absent.</span>
                    <div class="view-actions">
                        <button type="button" class="btn ghost" id="markAllPresent">Mark all present</button>
                        <button type="submit" class="btn primary">Save attendance</button>
                    </div>
                </div>
            </div>
        </form>

        <section class="card" style="margin-top:18px">
            <div class="card-head">
                <div>
                    <div class="card-title">Attendance summary</div>
                    <div class="card-sub">${esc(subject.name)} · all recorded dates</div>
                </div>
            </div>
            <div class="table-wrap">
                <table class="table">
                    <thead>
                        <tr><th>Student</th><th>Present</th><th>Late</th><th>Absent</th><th>Excused</th><th>Rate</th></tr>
                    </thead>
                    <tbody>
                        ${summary.students
                            .map(
                                (row) => `<tr>
                                    <td>
                                        <div class="cell-person">
                                            <span class="avatar">${esc(initials(row.name))}</span>
                                            <strong>${esc(row.name)}</strong>
                                        </div>
                                    </td>
                                    <td class="num">${row.present}</td>
                                    <td class="num">${row.late}</td>
                                    <td class="num">${row.absent}</td>
                                    <td class="num">${row.excused}</td>
                                    <td>
                                        <div style="display:flex;align-items:center;gap:10px;min-width:140px">
                                            <div class="progress ${row.rate >= 90 ? 'green' : row.rate >= 75 ? 'amber' : 'red'}" style="flex:1">
                                                <span style="width:${row.rate || 0}%"></span>
                                            </div>
                                            ${row.rate === null ? '<span class="muted" style="font-size:12px">—</span>' : pctPill(row.rate)}
                                        </div>
                                    </td>
                                </tr>`
                            )
                            .join('')}
                    </tbody>
                </table>
            </div>
        </section>`;

    wireAttendanceToolbar();

    const form = document.getElementById('attendanceForm');
    form.addEventListener('click', (event) => {
        const btn = event.target.closest('.seg button');
        if (!btn) return;
        btn.closest('.seg').querySelectorAll('button').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
    });

    document.getElementById('markAllPresent').addEventListener('click', () => {
        form.querySelectorAll('.seg').forEach((seg) => {
            seg.querySelectorAll('button').forEach((b) => {
                b.classList.toggle('active', b.dataset.status === 'present');
            });
        });
    });

    form.addEventListener('submit', async (event) => {
        event.preventDefault();
        const records = [...form.querySelectorAll('.seg')].map((seg) => ({
            student_id: Number(seg.dataset.student),
            status: seg.querySelector('.active')?.dataset.status || 'present'
        }));
        try {
            await api('/attendance', {
                method: 'POST',
                body: { subject_id: subjectId, date: state.attendance.date, records }
            });
            toast('Attendance saved.');
            renderAttendance();
        } catch (err) {
            toast(err.message, 'error');
        }
    });
}

function wireAttendanceToolbar() {
    const subjectSelect = document.getElementById('attSubject');
    const dateInput = document.getElementById('attDate');
    if (subjectSelect) {
        subjectSelect.addEventListener('change', () => {
            state.attendance.subjectId = Number(subjectSelect.value);
            renderAttendance();
        });
    }
    if (dateInput) {
        dateInput.addEventListener('change', () => {
            if (!dateInput.value) return;
            state.attendance.date = dateInput.value;
            renderAttendance();
        });
    }
}

// ---------------------------------------------------------------------------
// Recitation
// ---------------------------------------------------------------------------
async function renderRecitation() {
    const subjectId = (state.recitationSubjectId = ensureSubject(state.recitationSubjectId));
    const toolbar = `
        <div class="card">
            <div class="toolbar">
                <label class="field">
                    <span>Subject</span>
                    <select id="recitationSubject">${subjectOptions(subjectId)}</select>
                </label>
            </div>
        </div>`;

    if (!subjectId) {
        appMain.innerHTML = `
            <div class="view-head"><div><h2>Recitation points</h2><p>Award points for participation.</p></div></div>
            ${toolbar}
            <div class="card" style="margin-top:18px">${emptyState('No subjects yet', 'Add a subject first, then start awarding recitation points.', 'subjects', 'Add a subject')}</div>`;
        wireRecitationToolbar();
        return;
    }

    const [totals, log] = await Promise.all([
        api(`/recitations/totals?subject_id=${subjectId}`),
        api(`/recitations?subject_id=${subjectId}`)
    ]);
    const subject = state.subjects.find((s) => s.id === subjectId);

    appMain.innerHTML = `
        <div class="view-head">
            <div>
                <h2>Recitation points</h2>
                <p>${esc(subject.name)} · tap +1 or +2 to record a recitation today</p>
            </div>
        </div>
        ${toolbar}

        ${totals.students.length
            ? `<div class="student-cards" style="margin-top:18px">
                ${totals.students
                    .map(
                        (s) => `<div class="student-card">
                            <div class="student-card-top">
                                <span class="avatar">${esc(initials(s.name))}</span>
                                <strong>${esc(s.name)}</strong>
                            </div>
                            <div class="student-card-bottom">
                                <span class="points">${s.points}<small>pts</small></span>
                                <div class="points-actions">
                                    <button class="btn sm" data-point="1" data-student="${s.id}">+1</button>
                                    <button class="btn sm" data-point="2" data-student="${s.id}">+2</button>
                                </div>
                            </div>
                        </div>`
                    )
                    .join('')}
              </div>`
            : `<div class="card" style="margin-top:18px">${emptyState('No students yet', 'Add students first before awarding recitation points.', 'students', 'Add students')}</div>`}

        <section class="card" style="margin-top:18px">
            <div class="card-head">
                <div>
                    <div class="card-title">Recitation log</div>
                    <div class="card-sub">${log.entries.length} recent record${log.entries.length === 1 ? '' : 's'}</div>
                </div>
            </div>
            <div class="table-wrap">
                ${log.entries.length
                    ? `<table class="table">
                        <thead><tr><th>Date</th><th>Student</th><th>Points</th><th>Note</th><th></th></tr></thead>
                        <tbody>
                            ${log.entries
                                .map(
                                    (entry) => `<tr>
                                        <td class="num">${fmtDate(entry.date)}</td>
                                        <td>
                                            <div class="cell-person">
                                                <span class="avatar">${esc(initials(entry.student_name))}</span>
                                                <strong>${esc(entry.student_name)}</strong>
                                            </div>
                                        </td>
                                        <td><span class="pct good">+${entry.points}</span></td>
                                        <td class="muted">${esc(entry.note || '—')}</td>
                                        <td>
                                            <div class="row-actions">
                                                <button class="icon-btn danger" data-delete-recitation="${entry.id}" title="Delete">${ICONS.trash}</button>
                                            </div>
                                        </td>
                                    </tr>`
                                )
                                .join('')}
                        </tbody>
                    </table>`
                    : emptyState('No recitation records', 'Points you award will appear here.')}
            </div>
        </section>`;

    wireRecitationToolbar();

    appMain.querySelectorAll('[data-point]').forEach((btn) => {
        btn.addEventListener('click', async () => {
            btn.disabled = true;
            try {
                await api('/recitations', {
                    method: 'POST',
                    body: {
                        student_id: Number(btn.dataset.student),
                        subject_id: subjectId,
                        points: Number(btn.dataset.point)
                    }
                });
                toast(`+${btn.dataset.point} recitation point${btn.dataset.point === '1' ? '' : 's'} recorded.`);
                renderRecitation();
            } catch (err) {
                toast(err.message, 'error');
                btn.disabled = false;
            }
        });
    });

    appMain.querySelectorAll('[data-delete-recitation]').forEach((btn) => {
        btn.addEventListener('click', async () => {
            if (!window.confirm('Delete this recitation record?')) return;
            try {
                await api(`/recitations/${btn.dataset.deleteRecitation}`, { method: 'DELETE' });
                toast('Recitation record deleted.');
                renderRecitation();
            } catch (err) {
                toast(err.message, 'error');
            }
        });
    });
}

function wireRecitationToolbar() {
    const select = document.getElementById('recitationSubject');
    if (select) {
        select.addEventListener('change', () => {
            state.recitationSubjectId = Number(select.value);
            renderRecitation();
        });
    }
}

// ---------------------------------------------------------------------------
// Assessments
// ---------------------------------------------------------------------------
async function renderAssessments() {
    const subjectId = (state.assessmentSubjectId = ensureSubject(state.assessmentSubjectId));
    const toolbar = `
        <div class="card">
            <div class="toolbar">
                <label class="field">
                    <span>Subject</span>
                    <select id="assessmentSubject">${subjectOptions(subjectId)}</select>
                </label>
            </div>
        </div>`;

    if (!subjectId) {
        appMain.innerHTML = `
            <div class="view-head"><div><h2>Assessments</h2><p>Manage quizzes, exams and activities.</p></div></div>
            ${toolbar}
            <div class="card" style="margin-top:18px">${emptyState('No subjects yet', 'Add a subject first, then create assessments for it.', 'subjects', 'Add a subject')}</div>`;
        wireAssessmentToolbar();
        return;
    }

    const { assessments } = await api(`/assessments?subject_id=${subjectId}`);
    const subject = state.subjects.find((s) => s.id === subjectId);

    appMain.innerHTML = `
        <div class="view-head">
            <div>
                <h2>Assessments</h2>
                <p>${esc(subject.name)} · ${assessments.length} assessment${assessments.length === 1 ? '' : 's'}</p>
            </div>
            <div class="view-actions">
                <button class="btn primary" id="addAssessmentBtn">${ICONS.plus} New assessment</button>
            </div>
        </div>
        ${toolbar}

        <section class="card" style="margin-top:18px">
            <div class="card-head">
                <div>
                    <div class="card-title">Quizzes, exams &amp; activities</div>
                    <div class="card-sub">Enter scores per assessment to build the class records</div>
                </div>
            </div>
            <div class="card-body">
                ${assessments.length
                    ? `<div class="assessment-list">
                        ${assessments
                            .map(
                                (a) => `<div class="assessment-row">
                                    <span class="badge ${a.type}">${a.type}</span>
                                    <div class="assessment-main">
                                        <strong>${esc(a.title)}</strong>
                                        <small>${fmtDate(a.date)} · max ${a.max_score} points</small>
                                    </div>
                                    <div class="assessment-score">
                                        <strong>${a.scored} / ${state.students.length}</strong>
                                        <small>scores in</small>
                                    </div>
                                    <div class="view-actions">
                                        <button class="btn sm" data-enter-scores="${a.id}">Enter scores</button>
                                        <button class="icon-btn danger" data-delete-assessment="${a.id}" title="Delete">${ICONS.trash}</button>
                                    </div>
                                </div>`
                            )
                            .join('')}
                      </div>`
                    : emptyState('No assessments yet', 'Create a quiz, exam or activity to start recording scores.', null)}
            </div>
        </section>`;

    wireAssessmentToolbar();

    document.getElementById('addAssessmentBtn').addEventListener('click', () => openAssessmentModal(subjectId));

    appMain.querySelectorAll('[data-enter-scores]').forEach((btn) => {
        btn.addEventListener('click', () => openScoresModal(Number(btn.dataset.enterScores)));
    });

    appMain.querySelectorAll('[data-delete-assessment]').forEach((btn) => {
        btn.addEventListener('click', async () => {
            if (!window.confirm('Delete this assessment and all of its scores?')) return;
            try {
                await api(`/assessments/${btn.dataset.deleteAssessment}`, { method: 'DELETE' });
                toast('Assessment deleted.');
                renderAssessments();
            } catch (err) {
                toast(err.message, 'error');
            }
        });
    });
}

function wireAssessmentToolbar() {
    const select = document.getElementById('assessmentSubject');
    if (select) {
        select.addEventListener('change', () => {
            state.assessmentSubjectId = Number(select.value);
            renderAssessments();
        });
    }
}

function openAssessmentModal(subjectId) {
    openModal({
        title: 'New assessment',
        submitLabel: 'Create assessment',
        body: `
            <div class="field-row">
                <label class="field">
                    <span>Type</span>
                    <select name="type">
                        <option value="quiz">Quiz</option>
                        <option value="exam">Exam</option>
                        <option value="activity">Activity</option>
                    </select>
                </label>
                <label class="field">
                    <span>Date</span>
                    <input type="date" name="date" value="${todayISO()}" required>
                </label>
            </div>
            <label class="field">
                <span>Title</span>
                <input name="title" placeholder="e.g. Quiz 1 – Quadratic Equations" required>
            </label>
            <label class="field">
                <span>Maximum score</span>
                <input type="number" name="max_score" min="1" step="1" value="20" required>
            </label>`,
        onSubmit: async (fd) => {
            await api('/assessments', {
                method: 'POST',
                body: {
                    subject_id: subjectId,
                    type: fd.get('type'),
                    title: fd.get('title'),
                    date: fd.get('date'),
                    max_score: Number(fd.get('max_score'))
                }
            });
            toast('Assessment created.');
            renderAssessments();
        }
    });
}

async function openScoresModal(assessmentId) {
    const data = await api(`/assessments/${assessmentId}`);
    const a = data.assessment;
    const rows = data.students
        .map(
            (s) => `<tr>
                <td>${esc(s.name)}</td>
                <td style="text-align:right">
                    <input class="score-input" type="number" min="0" max="${a.max_score}" step="0.5"
                        data-student="${s.id}" value="${s.score ?? ''}" placeholder="—">
                </td>
                <td class="muted" style="text-align:right">/ ${a.max_score}</td>
            </tr>`
        )
        .join('');

    openModal({
        title: `Scores · ${a.title}`,
        submitLabel: 'Save scores',
        wide: true,
        body: `
            <p class="modal-note">${esc(a.subject_name)} · ${fmtDate(a.date)} · leave a field blank to mark it as not yet scored.</p>
            <div class="table-wrap">
                <table class="table">
                    <thead><tr><th>Student</th><th style="text-align:right">Score</th><th></th></tr></thead>
                    <tbody>${rows || '<tr><td colspan="3" class="muted">No students yet.</td></tr>'}</tbody>
                </table>
            </div>`,
        onSubmit: async (fd, form) => {
            const scores = {};
            form.querySelectorAll('.score-input').forEach((input) => {
                scores[input.dataset.student] = input.value === '' ? null : Number(input.value);
            });
            await api(`/assessments/${assessmentId}/scores`, { method: 'POST', body: { scores } });
            toast('Scores saved.');
            renderAssessments();
        }
    });
}

// ---------------------------------------------------------------------------
// Scores summary
// ---------------------------------------------------------------------------
async function renderScores() {
    const subjectId = (state.scoreSubjectId = ensureSubject(state.scoreSubjectId));
    const toolbar = `
        <div class="card">
            <div class="toolbar">
                <label class="field">
                    <span>Subject</span>
                    <select id="scoreSubject">${subjectOptions(subjectId)}</select>
                </label>
            </div>
        </div>`;

    if (!subjectId) {
        appMain.innerHTML = `
            <div class="view-head"><div><h2>Score summary</h2><p>See how each student is doing.</p></div></div>
            ${toolbar}
            <div class="card" style="margin-top:18px">${emptyState('No subjects yet', 'Add a subject and some assessments to see score summaries.', 'subjects', 'Add a subject')}</div>`;
        wireScoreToolbar();
        return;
    }

    const data = await api(`/scores/summary?subject_id=${subjectId}`);
    const subject = state.subjects.find((s) => s.id === subjectId);
    const hasAssessments = data.assessments.length > 0;
    const classAverage = hasAssessments && data.students.length
        ? Math.round((data.students.reduce((sum, s) => sum + (s.overall.pct ?? 0), 0) / data.students.length) * 10) / 10
        : null;

    const cell = (t) => {
        if (!t.max) return '<span class="muted">—</span>';
        return `<div style="display:flex;align-items:center;gap:8px;justify-content:flex-end">
            <span class="num">${t.earned} / ${t.max}</span>
            ${pctPill(t.pct)}
        </div>`;
    };

    appMain.innerHTML = `
        <div class="view-head">
            <div>
                <h2>Score summary</h2>
                <p>${esc(subject.name)} · totals per assessment type</p>
            </div>
        </div>
        ${toolbar}

        <section class="card" style="margin-top:18px">
            <div class="card-head">
                <div>
                    <div class="card-title">Class scores</div>
                    <div class="card-sub">Percentages are based on all recorded ${esc(subject.code)} assessments</div>
                </div>
                ${pctPill(classAverage)}
            </div>
            <div class="table-wrap">
                ${hasAssessments && data.students.length
                    ? `<table class="table" style="min-width:760px">
                        <thead>
                            <tr>
                                <th>Student</th>
                                <th style="text-align:right">Quizzes</th>
                                <th style="text-align:right">Exams</th>
                                <th style="text-align:right">Activities</th>
                                <th style="text-align:right">Overall</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${data.students
                                .map(
                                    (row) => `<tr>
                                        <td>
                                            <div class="cell-person">
                                                <span class="avatar">${esc(initials(row.name))}</span>
                                                <strong>${esc(row.name)}</strong>
                                            </div>
                                        </td>
                                        <td>${cell(row.totals.quiz)}</td>
                                        <td>${cell(row.totals.exam)}</td>
                                        <td>${cell(row.totals.activity)}</td>
                                        <td>${cell(row.overall)}</td>
                                    </tr>`
                                )
                                .join('')}
                        </tbody>
                    </table>`
                    : emptyState(
                        hasAssessments ? 'No students yet' : 'No assessments yet',
                        hasAssessments
                            ? 'Add students to start recording scores.'
                            : 'Create assessments and enter scores to build this summary.',
                        hasAssessments ? 'students' : 'assessments',
                        hasAssessments ? 'Add students' : 'Create assessment'
                    )}
            </div>
        </section>`;
    wireScoreToolbar();
}

function wireScoreToolbar() {
    const select = document.getElementById('scoreSubject');
    if (select) {
        select.addEventListener('change', () => {
            state.scoreSubjectId = Number(select.value);
            renderScores();
        });
    }
}

// ---------------------------------------------------------------------------
// Class funds
// ---------------------------------------------------------------------------
async function renderFunds() {
    const { entries, summary } = await api('/funds');

    appMain.innerHTML = `
        <div class="view-head">
            <div>
                <h2>Class funds</h2>
                <p>${entries.length} entr${entries.length === 1 ? 'y' : 'ies'} recorded</p>
            </div>
            <div class="view-actions">
                <button class="btn primary" id="addFundBtn">${ICONS.plus} Record entry</button>
            </div>
        </div>

        <div class="fund-grid">
            <div class="fund-card green">
                <div class="stat-label">Total collected</div>
                <div class="fund-value">${fmtMoney(summary.contributions)}</div>
                <div class="fund-note">Contributions from students</div>
            </div>
            <div class="fund-card red">
                <div class="stat-label">Total spent</div>
                <div class="fund-value">${fmtMoney(summary.expenses)}</div>
                <div class="fund-note">Class expenses paid</div>
            </div>
            <div class="fund-card indigo">
                <div class="stat-label">Current balance</div>
                <div class="fund-value">${fmtMoney(summary.balance)}</div>
                <div class="fund-note">Collected minus spent</div>
            </div>
        </div>

        <section class="card">
            <div class="card-head">
                <div>
                    <div class="card-title">Fund history</div>
                    <div class="card-sub">Every contribution and expense</div>
                </div>
            </div>
            <div class="table-wrap">
                ${entries.length
                    ? `<table class="table">
                        <thead><tr><th>Date</th><th>Description</th><th>Type</th><th style="text-align:right">Amount</th><th></th></tr></thead>
                        <tbody>
                            ${entries
                                .map(
                                    (entry) => `<tr>
                                        <td class="num">${fmtDate(entry.date)}</td>
                                        <td>
                                            <strong style="font-weight:600">${esc(entry.description)}</strong>
                                            ${entry.student_name ? `<div class="muted" style="font-size:12px;margin-top:2px">${esc(entry.student_name)}</div>` : ''}
                                        </td>
                                        <td><span class="badge ${entry.type}">${entry.type}</span></td>
                                        <td style="text-align:right">
                                            <span class="money ${entry.type === 'contribution' ? 'positive' : 'negative'}">
                                                ${entry.type === 'contribution' ? '+' : '−'}${fmtMoney(entry.amount)}
                                            </span>
                                        </td>
                                        <td>
                                            <div class="row-actions">
                                                <button class="icon-btn danger" data-delete-fund="${entry.id}" title="Delete">${ICONS.trash}</button>
                                            </div>
                                        </td>
                                    </tr>`
                                )
                                .join('')}
                        </tbody>
                    </table>`
                    : emptyState('No fund entries yet', 'Record a contribution or expense to start the class fund ledger.')}
            </div>
        </section>`;

    document.getElementById('addFundBtn').addEventListener('click', openFundModal);

    appMain.querySelectorAll('[data-delete-fund]').forEach((btn) => {
        btn.addEventListener('click', async () => {
            if (!window.confirm('Delete this fund entry?')) return;
            try {
                await api(`/funds/${btn.dataset.deleteFund}`, { method: 'DELETE' });
                toast('Fund entry deleted.');
                renderFunds();
            } catch (err) {
                toast(err.message, 'error');
            }
        });
    });
}

function openFundModal() {
    const studentOptions = state.students
        .map((s) => `<option value="${s.id}">${esc(s.name)}</option>`)
        .join('');

    openModal({
        title: 'Record fund entry',
        submitLabel: 'Save entry',
        body: `
            <div class="field-row">
                <label class="field">
                    <span>Type</span>
                    <select name="type">
                        <option value="contribution">Contribution</option>
                        <option value="expense">Expense</option>
                    </select>
                </label>
                <label class="field">
                    <span>Date</span>
                    <input type="date" name="date" value="${todayISO()}" required>
                </label>
            </div>
            <label class="field">
                <span>Description</span>
                <input name="description" placeholder="e.g. Class fund contribution" required>
            </label>
            <div class="field-row">
                <label class="field">
                    <span>Amount (₱)</span>
                    <input type="number" name="amount" min="0.01" step="0.01" placeholder="0.00" required>
                </label>
                <label class="field">
                    <span>Student (optional)</span>
                    <select name="student_id">
                        <option value="">Not linked to a student</option>
                        ${studentOptions}
                    </select>
                </label>
            </div>`,
        onSubmit: async (fd) => {
            await api('/funds', {
                method: 'POST',
                body: {
                    type: fd.get('type'),
                    date: fd.get('date'),
                    description: fd.get('description'),
                    amount: Number(fd.get('amount')),
                    student_id: fd.get('student_id') || null
                }
            });
            toast('Fund entry saved.');
            renderFunds();
        }
    });
}

// ---------------------------------------------------------------------------
// Boot
// ---------------------------------------------------------------------------
const renderers = {
    dashboard: renderDashboard,
    schedule: renderSchedule,
    students: renderStudents,
    subjects: renderSubjects,
    attendance: renderAttendance,
    recitation: renderRecitation,
    assessments: renderAssessments,
    scores: renderScores,
    funds: renderFunds
};

document.addEventListener('click', (event) => {
    const goto = event.target.closest('[data-goto]');
    if (goto) {
        location.hash = goto.dataset.goto;
    }
});

async function boot() {
    try {
        const { user } = await api('/me');
        state.user = user;
    } catch {
        return;
    }

    document.getElementById('userName').textContent = state.user.name;
    document.getElementById('userAvatar').textContent = initials(state.user.name);
    todayLabel.textContent = new Date().toLocaleDateString('en-PH', {
        weekday: 'long',
        month: 'short',
        day: 'numeric',
        year: 'numeric'
    });

    try {
        await refreshBasics();
    } catch (err) {
        toast(err.message, 'error');
    }

    if (state.subjects.length) {
        state.attendance.subjectId = state.subjects[0].id;
        state.recitationSubjectId = state.subjects[0].id;
        state.assessmentSubjectId = state.subjects[0].id;
        state.scoreSubjectId = state.subjects[0].id;
    }

    document.querySelectorAll('.nav-item').forEach((btn) => {
        btn.addEventListener('click', () => {
            location.hash = btn.dataset.view;
        });
    });

    document.getElementById('logoutBtn').addEventListener('click', async () => {
        try {
            await api('/logout', { method: 'POST' });
        } finally {
            window.location.href = 'index.html?manual=1';
        }
    });

    window.addEventListener('hashchange', () => {
        navigate(location.hash.replace('#', ''));
    });

    navigate(location.hash.replace('#', '') || 'dashboard');
}

boot();

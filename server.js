const path = require('path');
const express = require('express');
const session = require('express-session');
const bcrypt = require('bcryptjs');
const db = require('./db');

const app = express();
const PORT = process.env.PORT || 3000;

// Render terminates TLS at its proxy, so trust the forwarded protocol.
app.set('trust proxy', 1);

// The frontend lives on GitHub Pages and the API on Render. Allow those
// origins to talk to the API with credentials (session cookies).
const isProduction =
    process.env.NODE_ENV === 'production' ||
    process.env.RENDER === 'true' ||
    Boolean(process.env.RENDER_EXTERNAL_URL);

const allowedOrigins = (
    process.env.ALLOWED_ORIGINS ||
    [
        'https://achxearon.github.io',
        'http://localhost:3000',
        'http://127.0.0.1:3000',
        'http://localhost:8080',
        'http://127.0.0.1:8080'
    ].join(',')
)
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

app.use((req, res, next) => {
    const origin = req.headers.origin;
    if (origin && allowedOrigins.includes(origin)) {
        res.setHeader('Access-Control-Allow-Origin', origin);
        res.setHeader('Access-Control-Allow-Credentials', 'true');
        res.setHeader('Vary', 'Origin');
    }
    if (req.method === 'OPTIONS') {
        res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
        res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
        res.setHeader('Access-Control-Max-Age', '86400');
        return res.sendStatus(204);
    }
    next();
});

app.use(express.json());
app.use(
    session({
        secret: process.env.SESSION_SECRET || 'classroom-manager-secret',
        resave: false,
        saveUninitialized: false,
        proxy: true,
        cookie: {
            httpOnly: true,
            sameSite: process.env.COOKIE_SAMESITE || (isProduction ? 'none' : 'lax'),
            secure: process.env.COOKIE_SECURE
                ? process.env.COOKIE_SECURE === 'true'
                : isProduction,
            maxAge: 1000 * 60 * 60 * 24 * 30
        }
    })
);
app.use(express.static(path.join(__dirname, 'public')));

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
function fail(message, status = 400) {
    const err = new Error(message);
    err.status = status;
    throw err;
}

function text(value) {
    return typeof value === 'string' ? value.trim() : '';
}

function requireAuth(req, res, next) {
    if (!req.session.user) return res.status(401).json({ error: 'Please sign in first.' });
    next();
}

const DAY_ORDER = `CASE day
    WHEN 'Monday' THEN 1 WHEN 'Tuesday' THEN 2 WHEN 'Wednesday' THEN 3
    WHEN 'Thursday' THEN 4 WHEN 'Friday' THEN 5 WHEN 'Saturday' THEN 6 END`;

// ---------------------------------------------------------------------------
// Health check (public)
// ---------------------------------------------------------------------------
app.get('/api/health', (req, res) => {
    res.json({ ok: true, service: 'bit-ct2b-class-manager-api' });
});

// ---------------------------------------------------------------------------
// Auth
// ---------------------------------------------------------------------------
app.post('/api/login', (req, res) => {
    const email = text(req.body.email).toLowerCase();
    const password = text(req.body.password);
    if (!email || !password) fail('Email and password are required.');

    const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
    if (!user || !bcrypt.compareSync(password, user.password_hash)) {
        fail('Incorrect email or password.', 401);
    }

    req.session.user = { id: user.id, name: user.name, email: user.email, role: user.role };
    res.json({ user: req.session.user });
});

app.post('/api/logout', (req, res) => {
    req.session.destroy(() => res.json({ ok: true }));
});

// Convenience for the class project: sign in as the class mayor without a
// password. Disable with AUTOLOGIN=off in the environment.
app.post('/api/autologin', (req, res) => {
    if (process.env.AUTOLOGIN === 'off') return fail('Auto sign-in is disabled.', 403);
    const user =
        db.prepare("SELECT * FROM users WHERE role = 'mayor' ORDER BY id LIMIT 1").get() ||
        db.prepare('SELECT * FROM users ORDER BY id LIMIT 1').get();
    if (!user) fail('No account exists yet.', 404);
    req.session.user = { id: user.id, name: user.name, email: user.email, role: user.role };
    res.json({ user: req.session.user });
});

app.get('/api/me', (req, res) => {
    if (!req.session.user) return res.status(401).json({ error: 'Not signed in.' });
    res.json({ user: req.session.user });
});

// Everything below requires a signed-in user
app.use('/api', requireAuth);

// ---------------------------------------------------------------------------
// Students
// ---------------------------------------------------------------------------
app.get('/api/students', (req, res) => {
    const students = db.prepare('SELECT * FROM students ORDER BY name').all();
    res.json({ students });
});

app.post('/api/students', (req, res) => {
    const name = text(req.body.name);
    if (!name) fail('Student name is required.');
    const info = db.prepare('INSERT INTO students (name, student_no, email) VALUES (?, ?, ?)').run(
        name,
        text(req.body.student_no) || null,
        text(req.body.email) || null
    );
    res.status(201).json({ student: db.prepare('SELECT * FROM students WHERE id = ?').get(info.lastInsertRowid) });
});

app.put('/api/students/:id', (req, res) => {
    const name = text(req.body.name);
    if (!name) fail('Student name is required.');
    const info = db.prepare('UPDATE students SET name = ?, student_no = ?, email = ? WHERE id = ?').run(
        name,
        text(req.body.student_no) || null,
        text(req.body.email) || null,
        req.params.id
    );
    if (!info.changes) fail('Student not found.', 404);
    res.json({ student: db.prepare('SELECT * FROM students WHERE id = ?').get(req.params.id) });
});

app.delete('/api/students/:id', (req, res) => {
    const info = db.prepare('DELETE FROM students WHERE id = ?').run(req.params.id);
    if (!info.changes) fail('Student not found.', 404);
    res.json({ ok: true });
});

// ---------------------------------------------------------------------------
// Subjects
// ---------------------------------------------------------------------------
app.get('/api/subjects', (req, res) => {
    res.json({ subjects: db.prepare('SELECT * FROM subjects ORDER BY name').all() });
});

app.post('/api/subjects', (req, res) => {
    const code = text(req.body.code);
    const name = text(req.body.name);
    if (!code || !name) fail('Subject code and name are required.');
    const info = db.prepare('INSERT INTO subjects (code, name, instructor, color) VALUES (?, ?, ?, ?)').run(
        code,
        name,
        text(req.body.instructor) || null,
        text(req.body.color) || '#4b6b63'
    );
    res.status(201).json({ subject: db.prepare('SELECT * FROM subjects WHERE id = ?').get(info.lastInsertRowid) });
});

app.put('/api/subjects/:id', (req, res) => {
    const code = text(req.body.code);
    const name = text(req.body.name);
    if (!code || !name) fail('Subject code and name are required.');
    const info = db.prepare('UPDATE subjects SET code = ?, name = ?, instructor = ?, color = ? WHERE id = ?').run(
        code,
        name,
        text(req.body.instructor) || null,
        text(req.body.color) || '#4b6b63',
        req.params.id
    );
    if (!info.changes) fail('Subject not found.', 404);
    res.json({ subject: db.prepare('SELECT * FROM subjects WHERE id = ?').get(req.params.id) });
});

app.delete('/api/subjects/:id', (req, res) => {
    const info = db.prepare('DELETE FROM subjects WHERE id = ?').run(req.params.id);
    if (!info.changes) fail('Subject not found.', 404);
    res.json({ ok: true });
});

// ---------------------------------------------------------------------------
// Schedule
// ---------------------------------------------------------------------------
app.get('/api/schedule', (req, res) => {
    const slots = db
        .prepare(
            `SELECT sc.*, su.code, su.name AS subject_name, su.color, su.instructor
             FROM schedule sc JOIN subjects su ON su.id = sc.subject_id
             ORDER BY ${DAY_ORDER}, sc.start_time`
        )
        .all();
    res.json({ slots });
});

app.post('/api/schedule', (req, res) => {
    const subjectId = Number(req.body.subject_id);
    const day = text(req.body.day);
    const start = text(req.body.start_time);
    const end = text(req.body.end_time);
    const validDays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    if (!subjectId) fail('Choose a subject.');
    if (!validDays.includes(day)) fail('Choose a valid day.');
    if (!start || !end) fail('Start and end time are required.');
    if (start >= end) fail('End time must be after the start time.');

    const clash = db
        .prepare(
            `SELECT id FROM schedule
             WHERE day = ? AND start_time < ? AND end_time > ?`
        )
        .get(day, end, start);
    if (clash) fail('That time slot overlaps an existing class.');

    const info = db.prepare('INSERT INTO schedule (subject_id, day, start_time, end_time, room) VALUES (?, ?, ?, ?, ?)').run(
        subjectId,
        day,
        start,
        end,
        text(req.body.room) || null
    );
    res.status(201).json({ slot: db.prepare('SELECT * FROM schedule WHERE id = ?').get(info.lastInsertRowid) });
});

app.delete('/api/schedule/:id', (req, res) => {
    const info = db.prepare('DELETE FROM schedule WHERE id = ?').run(req.params.id);
    if (!info.changes) fail('Schedule entry not found.', 404);
    res.json({ ok: true });
});

// ---------------------------------------------------------------------------
// Attendance
// ---------------------------------------------------------------------------
app.get('/api/attendance', (req, res) => {
    const subjectId = Number(req.query.subject_id);
    const date = text(req.query.date);
    if (!subjectId) fail('Choose a subject.');
    if (!date) fail('Choose a date.');

    const students = db.prepare('SELECT id, name FROM students ORDER BY name').all();
    const saved = db
        .prepare('SELECT student_id, status FROM attendance WHERE subject_id = ? AND date = ?')
        .all(subjectId, date);
    const map = Object.fromEntries(saved.map((row) => [row.student_id, row.status]));

    res.json({
        date,
        students: students.map((s) => ({ ...s, status: map[s.id] || 'present' }))
    });
});

app.post('/api/attendance', (req, res) => {
    const subjectId = Number(req.body.subject_id);
    const date = text(req.body.date);
    const records = Array.isArray(req.body.records) ? req.body.records : [];
    if (!subjectId) fail('Choose a subject.');
    if (!date) fail('Choose a date.');
    if (!records.length) fail('No attendance records were submitted.');

    const valid = ['present', 'late', 'absent', 'excused'];
    const save = db.prepare(
        `INSERT INTO attendance (student_id, subject_id, date, status) VALUES (?, ?, ?, ?)
         ON CONFLICT (student_id, subject_id, date) DO UPDATE SET status = excluded.status`
    );
    const run = db.transaction(() => {
        for (const row of records) {
            if (!row.student_id || !valid.includes(row.status)) fail('Invalid attendance record.');
            save.run(Number(row.student_id), subjectId, date, row.status);
        }
    });
    run();
    res.json({ ok: true, saved: records.length });
});

app.get('/api/attendance/summary', (req, res) => {
    const subjectId = Number(req.query.subject_id);
    const filter = subjectId ? 'AND a.subject_id = ?' : '';
    const params = subjectId ? [subjectId] : [];
    const rows = db
        .prepare(
            `SELECT s.id, s.name,
                    COUNT(a.id) AS sessions,
                    COALESCE(SUM(a.status = 'present'), 0) AS present,
                    COALESCE(SUM(a.status = 'late'), 0) AS late,
                    COALESCE(SUM(a.status = 'absent'), 0) AS absent,
                    COALESCE(SUM(a.status = 'excused'), 0) AS excused
             FROM students s
             LEFT JOIN attendance a ON a.student_id = s.id ${filter}
             GROUP BY s.id
             ORDER BY s.name`
        )
        .all(...params);
    res.json({
        students: rows.map((r) => ({
            ...r,
            rate: r.sessions ? Math.round(((r.present + r.late) / r.sessions) * 1000) / 10 : null
        }))
    });
});

// ---------------------------------------------------------------------------
// Recitation
// ---------------------------------------------------------------------------
app.get('/api/recitations', (req, res) => {
    const subjectId = Number(req.query.subject_id);
    const filter = subjectId ? 'WHERE r.subject_id = ?' : '';
    const params = subjectId ? [subjectId] : [];
    const entries = db
        .prepare(
            `SELECT r.*, s.name AS student_name, su.code, su.name AS subject_name, su.color
             FROM recitations r
             JOIN students s ON s.id = r.student_id
             JOIN subjects su ON su.id = r.subject_id
             ${filter}
             ORDER BY r.date DESC, r.id DESC
             LIMIT 100`
        )
        .all(...params);
    res.json({ entries });
});

app.post('/api/recitations', (req, res) => {
    const studentId = Number(req.body.student_id);
    const subjectId = Number(req.body.subject_id);
    const points = Number(req.body.points) || 1;
    const date = text(req.body.date) || new Date().toISOString().slice(0, 10);
    if (!studentId || !subjectId) fail('Choose a student and a subject.');
    if (points < 1 || points > 10) fail('Points must be between 1 and 10.');

    const info = db
        .prepare('INSERT INTO recitations (student_id, subject_id, date, points, note) VALUES (?, ?, ?, ?, ?)')
        .run(studentId, subjectId, date, points, text(req.body.note) || null);
    res.status(201).json({ entry: db.prepare('SELECT * FROM recitations WHERE id = ?').get(info.lastInsertRowid) });
});

app.delete('/api/recitations/:id', (req, res) => {
    const info = db.prepare('DELETE FROM recitations WHERE id = ?').run(req.params.id);
    if (!info.changes) fail('Recitation entry not found.', 404);
    res.json({ ok: true });
});

app.get('/api/recitations/totals', (req, res) => {
    const subjectId = Number(req.query.subject_id);
    const filter = subjectId ? 'AND r.subject_id = ?' : '';
    const params = subjectId ? [subjectId] : [];
    const rows = db
        .prepare(
            `SELECT s.id, s.name, COALESCE(SUM(r.points), 0) AS points, COUNT(r.id) AS recitations
             FROM students s
             LEFT JOIN recitations r ON r.student_id = s.id ${filter}
             GROUP BY s.id
             ORDER BY points DESC, s.name`
        )
        .all(...params);
    res.json({ students: rows });
});

// ---------------------------------------------------------------------------
// Assessments & scores
// ---------------------------------------------------------------------------
app.get('/api/assessments', (req, res) => {
    const subjectId = Number(req.query.subject_id);
    const filter = subjectId ? 'WHERE a.subject_id = ?' : '';
    const params = subjectId ? [subjectId] : [];
    const assessments = db
        .prepare(
            `SELECT a.*, su.code, su.name AS subject_name, su.color,
                    (SELECT COUNT(*) FROM scores sc WHERE sc.assessment_id = a.id) AS scored
             FROM assessments a JOIN subjects su ON su.id = a.subject_id
             ${filter}
             ORDER BY a.date DESC, a.id DESC`
        )
        .all(...params);
    res.json({ assessments });
});

app.post('/api/assessments', (req, res) => {
    const subjectId = Number(req.body.subject_id);
    const type = text(req.body.type);
    const title = text(req.body.title);
    const date = text(req.body.date) || new Date().toISOString().slice(0, 10);
    const maxScore = Number(req.body.max_score);
    if (!subjectId) fail('Choose a subject.');
    if (!['quiz', 'exam', 'activity'].includes(type)) fail('Choose an assessment type.');
    if (!title) fail('Assessment title is required.');
    if (!maxScore || maxScore <= 0) fail('Maximum score must be greater than zero.');

    const info = db
        .prepare('INSERT INTO assessments (subject_id, type, title, date, max_score) VALUES (?, ?, ?, ?, ?)')
        .run(subjectId, type, title, date, maxScore);
    res.status(201).json({ assessment: db.prepare('SELECT * FROM assessments WHERE id = ?').get(info.lastInsertRowid) });
});

app.delete('/api/assessments/:id', (req, res) => {
    const info = db.prepare('DELETE FROM assessments WHERE id = ?').run(req.params.id);
    if (!info.changes) fail('Assessment not found.', 404);
    res.json({ ok: true });
});

app.get('/api/assessments/:id', (req, res) => {
    const assessment = db
        .prepare(
            `SELECT a.*, su.code, su.name AS subject_name
             FROM assessments a JOIN subjects su ON su.id = a.subject_id
             WHERE a.id = ?`
        )
        .get(req.params.id);
    if (!assessment) fail('Assessment not found.', 404);

    const students = db.prepare('SELECT id, name FROM students ORDER BY name').all();
    const scores = db.prepare('SELECT student_id, score FROM scores WHERE assessment_id = ?').all(assessment.id);
    const map = Object.fromEntries(scores.map((row) => [row.student_id, row.score]));

    res.json({
        assessment,
        students: students.map((s) => ({ ...s, score: map[s.id] ?? null }))
    });
});

app.post('/api/assessments/:id/scores', (req, res) => {
    const assessment = db.prepare('SELECT * FROM assessments WHERE id = ?').get(req.params.id);
    if (!assessment) fail('Assessment not found.', 404);

    const scores = req.body.scores && typeof req.body.scores === 'object' ? req.body.scores : {};
    const upsert = db.prepare(
        `INSERT INTO scores (assessment_id, student_id, score) VALUES (?, ?, ?)
         ON CONFLICT (assessment_id, student_id) DO UPDATE SET score = excluded.score`
    );
    const remove = db.prepare('DELETE FROM scores WHERE assessment_id = ? AND student_id = ?');

    const run = db.transaction(() => {
        for (const [studentId, raw] of Object.entries(scores)) {
            if (raw === null || raw === '') {
                remove.run(assessment.id, Number(studentId));
                continue;
            }
            const value = Number(raw);
            if (Number.isNaN(value) || value < 0 || value > assessment.max_score) {
                fail(`Score must be between 0 and ${assessment.max_score}.`);
            }
            upsert.run(assessment.id, Number(studentId), value);
        }
    });
    run();
    res.json({ ok: true });
});

app.get('/api/scores/summary', (req, res) => {
    const subjectId = Number(req.query.subject_id);
    if (!subjectId) fail('Choose a subject.');

    const assessments = db
        .prepare('SELECT id, type, title, max_score FROM assessments WHERE subject_id = ? ORDER BY date, id')
        .all(subjectId);
    const students = db.prepare('SELECT id, name FROM students ORDER BY name').all();
    const scores = db
        .prepare(
            `SELECT sc.assessment_id, sc.student_id, sc.score
             FROM scores sc JOIN assessments a ON a.id = sc.assessment_id
             WHERE a.subject_id = ?`
        )
        .all(subjectId);

    const scoreMap = new Map();
    for (const row of scores) scoreMap.set(`${row.assessment_id}:${row.student_id}`, row.score);

    const rows = students.map((student) => {
        const totals = {
            quiz: { earned: 0, max: 0 },
            exam: { earned: 0, max: 0 },
            activity: { earned: 0, max: 0 }
        };
        const perAssessment = {};
        for (const a of assessments) {
            const score = scoreMap.get(`${a.id}:${student.id}`);
            perAssessment[a.id] = score ?? null;
            totals[a.type].max += a.max_score;
            totals[a.type].earned += score ?? 0;
        }
        for (const key of Object.keys(totals)) {
            const t = totals[key];
            t.pct = t.max ? Math.round((t.earned / t.max) * 1000) / 10 : null;
        }
        const overallMax = Object.values(totals).reduce((sum, t) => sum + t.max, 0);
        const overallEarned = Object.values(totals).reduce((sum, t) => sum + t.earned, 0);
        return {
            id: student.id,
            name: student.name,
            scores: perAssessment,
            totals,
            overall: {
                earned: overallEarned,
                max: overallMax,
                pct: overallMax ? Math.round((overallEarned / overallMax) * 1000) / 10 : null
            }
        };
    });

    res.json({ assessments, students: rows });
});

// ---------------------------------------------------------------------------
// Class funds
// ---------------------------------------------------------------------------
function fundSummary() {
    const row = db
        .prepare(
            `SELECT
                COALESCE(SUM(CASE WHEN type = 'contribution' THEN amount END), 0) AS contributions,
                COALESCE(SUM(CASE WHEN type = 'expense' THEN amount END), 0) AS expenses
             FROM funds`
        )
        .get();
    return {
        contributions: row.contributions,
        expenses: row.expenses,
        balance: row.contributions - row.expenses
    };
}

app.get('/api/funds', (req, res) => {
    const entries = db
        .prepare(
            `SELECT f.*, s.name AS student_name
             FROM funds f LEFT JOIN students s ON s.id = f.student_id
             ORDER BY f.date DESC, f.id DESC`
        )
        .all();
    res.json({ entries, summary: fundSummary() });
});

app.post('/api/funds', (req, res) => {
    const description = text(req.body.description);
    const type = text(req.body.type);
    const amount = Number(req.body.amount);
    const date = text(req.body.date) || new Date().toISOString().slice(0, 10);
    if (!description) fail('Description is required.');
    if (!['contribution', 'expense'].includes(type)) fail('Choose contribution or expense.');
    if (!amount || amount <= 0) fail('Amount must be greater than zero.');

    const studentId = req.body.student_id ? Number(req.body.student_id) : null;
    const info = db
        .prepare('INSERT INTO funds (date, description, type, amount, student_id) VALUES (?, ?, ?, ?, ?)')
        .run(date, description, type, amount, studentId);
    res.status(201).json({ entry: db.prepare('SELECT * FROM funds WHERE id = ?').get(info.lastInsertRowid) });
});

app.delete('/api/funds/:id', (req, res) => {
    const info = db.prepare('DELETE FROM funds WHERE id = ?').run(req.params.id);
    if (!info.changes) fail('Fund entry not found.', 404);
    res.json({ ok: true });
});

// ---------------------------------------------------------------------------
// Dashboard
// ---------------------------------------------------------------------------
app.get('/api/dashboard', (req, res) => {
    const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const today = dayNames[new Date().getDay()];

    const studentCount = db.prepare('SELECT COUNT(*) c FROM students').get().c;
    const subjectCount = db.prepare('SELECT COUNT(*) c FROM subjects').get().c;
    const assessmentCount = db.prepare('SELECT COUNT(*) c FROM assessments').get().c;

    const todaySchedule = db
        .prepare(
            `SELECT sc.*, su.code, su.name AS subject_name, su.color
             FROM schedule sc JOIN subjects su ON su.id = sc.subject_id
             WHERE sc.day = ? ORDER BY sc.start_time`
        )
        .all(today);

    const attendance = db
        .prepare(
            `SELECT COALESCE(SUM(status IN ('present','late')), 0) AS attended, COUNT(*) AS total
             FROM attendance`
        )
        .get();
    const attendanceRate = attendance.total
        ? Math.round((attendance.attended / attendance.total) * 1000) / 10
        : null;

    const subjectAttendance = db
        .prepare(
            `SELECT su.id, su.code, su.name, su.color,
                    COUNT(a.id) AS total,
                    COALESCE(SUM(a.status IN ('present','late')), 0) AS attended
             FROM subjects su
             LEFT JOIN attendance a ON a.subject_id = su.id
             GROUP BY su.id ORDER BY su.name`
        )
        .all()
        .map((row) => ({
            ...row,
            rate: row.total ? Math.round((row.attended / row.total) * 1000) / 10 : null
        }));

    const recentRecitations = db
        .prepare(
            `SELECT r.id, r.date, r.points, r.note, s.name AS student_name, su.code
             FROM recitations r
             JOIN students s ON s.id = r.student_id
             JOIN subjects su ON su.id = r.subject_id
             ORDER BY r.date DESC, r.id DESC LIMIT 6`
        )
        .all();

    res.json({
        today,
        stats: { students: studentCount, subjects: subjectCount, assessments: assessmentCount },
        attendanceRate,
        todaySchedule,
        subjectAttendance,
        recentRecitations,
        funds: fundSummary()
    });
});

// ---------------------------------------------------------------------------
// Errors
// ---------------------------------------------------------------------------
app.use('/api', (req, res) => res.status(404).json({ error: 'Not found.' }));

app.use((err, req, res, next) => {
    if (res.headersSent) return next(err);
    const status = err.status || 500;
    if (status >= 500) console.error(err);
    res.status(status).json({ error: err.message || 'Something went wrong.' });
});

app.listen(PORT, () => {
    console.log(`BIT-CT2B Class Manager running at http://localhost:${PORT}`);
});

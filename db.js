const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');
const bcrypt = require('bcryptjs');

// DATA_DIR lets Render mount a persistent disk (for example /var/data).
const dataDir = process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : __dirname;
fs.mkdirSync(dataDir, { recursive: true });

const db = new Database(path.join(dataDir, 'data.db'));
db.pragma('foreign_keys = ON');
db.pragma('journal_mode = WAL');

db.exec(`
CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'mayor'
);

CREATE TABLE IF NOT EXISTS students (
    id INTEGER PRIMARY KEY,
    name TEXT NOT NULL,
    student_no TEXT,
    email TEXT,
    created_at TEXT NOT NULL DEFAULT (date('now'))
);

CREATE TABLE IF NOT EXISTS subjects (
    id INTEGER PRIMARY KEY,
    code TEXT NOT NULL,
    name TEXT NOT NULL,
    instructor TEXT,
    color TEXT NOT NULL DEFAULT '#4b6b63'
);

CREATE TABLE IF NOT EXISTS schedule (
    id INTEGER PRIMARY KEY,
    subject_id INTEGER NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
    day TEXT NOT NULL CHECK (day IN ('Monday','Tuesday','Wednesday','Thursday','Friday','Saturday')),
    start_time TEXT NOT NULL,
    end_time TEXT NOT NULL,
    room TEXT
);

CREATE TABLE IF NOT EXISTS attendance (
    id INTEGER PRIMARY KEY,
    student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    subject_id INTEGER NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
    date TEXT NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('present','late','absent','excused')),
    UNIQUE (student_id, subject_id, date)
);

CREATE TABLE IF NOT EXISTS recitations (
    id INTEGER PRIMARY KEY,
    student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    subject_id INTEGER NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
    date TEXT NOT NULL,
    points INTEGER NOT NULL DEFAULT 1,
    note TEXT
);

CREATE TABLE IF NOT EXISTS assessments (
    id INTEGER PRIMARY KEY,
    subject_id INTEGER NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
    type TEXT NOT NULL CHECK (type IN ('quiz','exam','activity')),
    title TEXT NOT NULL,
    date TEXT NOT NULL,
    max_score REAL NOT NULL DEFAULT 100
);

CREATE TABLE IF NOT EXISTS scores (
    id INTEGER PRIMARY KEY,
    assessment_id INTEGER NOT NULL REFERENCES assessments(id) ON DELETE CASCADE,
    student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    score REAL,
    UNIQUE (assessment_id, student_id)
);

CREATE TABLE IF NOT EXISTS funds (
    id INTEGER PRIMARY KEY,
    date TEXT NOT NULL,
    description TEXT NOT NULL,
    type TEXT NOT NULL CHECK (type IN ('contribution','expense')),
    amount REAL NOT NULL,
    student_id INTEGER REFERENCES students(id) ON DELETE SET NULL
);
`);

// ---------------------------------------------------------------------------
// Seed data (only inserted the first time the app runs)
// ---------------------------------------------------------------------------
const localISO = (d) => {
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

const daysAgo = (n) => {
    const d = new Date();
    d.setDate(d.getDate() - n);
    return localISO(d);
};

if (!db.prepare('SELECT COUNT(*) c FROM users').get().c) {
    db.prepare('INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)').run(
        'Class Mayor',
        'mayor@classroom.app',
        bcrypt.hashSync('mayor123', 10),
        'mayor'
    );
}

if (!db.prepare('SELECT COUNT(*) c FROM students').get().c) {
    const addStudent = db.prepare('INSERT INTO students (name, student_no, email) VALUES (?, ?, ?)');
    const students = [
        ['Alyssa Ramos', '2026-0001', 'alyssa.ramos@school.edu'],
        ['Marco Villanueva', '2026-0002', 'marco.villanueva@school.edu'],
        ['Jasmine Cruz', '2026-0003', 'jasmine.cruz@school.edu'],
        ['Kian Delos Santos', '2026-0004', 'kian.delos@school.edu'],
        ['Sofia Mendoza', '2026-0005', 'sofia.mendoza@school.edu'],
        ['Gabriel Bautista', '2026-0006', 'gabriel.bautista@school.edu'],
        ['Chloe Navarro', '2026-0007', 'chloe.navarro@school.edu'],
        ['Nathan Aquino', '2026-0008', 'nathan.aquino@school.edu'],
        ['Isabel Garcia', '2026-0009', 'isabel.garcia@school.edu'],
        ['Diego Torres', '2026-0010', 'diego.torres@school.edu']
    ];
    students.forEach((s) => addStudent.run(...s));
}

// BIT CT 2B — first semester timetable
if (!db.prepare('SELECT COUNT(*) c FROM subjects').get().c) {
    const addSubject = db.prepare('INSERT INTO subjects (code, name, instructor, color) VALUES (?, ?, ?, ?)');
    const subjects = [
        ['TCW 101', 'The Contemporary World', 'Manzano, Carl Adrian S.', '#44607a'],
        ['PDGS 103', 'Personality Development and Gender Sensitivity', 'Christensen, Dolores', '#8a5a63'],
        ['CT 223C', 'Industrial Computer Systems Management', 'Pantanilla, Jude Daryl D.', '#4b6b63'],
        ['MTM 103', 'Materials Technology Management', 'Pantanilla, Jude Daryl D.', '#8a6b3d'],
        ['AAP 101', 'Art Appreciation', 'Crespo, Dyan Grace O.', '#6b7451'],
        ['QCA 103', 'Quality Control and Assurance', 'Lucas, Argel H.', '#6a5a78'],
        ['PE13', 'PATHFit 4', 'Advincula, Joimy M.', '#9a5340'],
        ['CT 223B', 'Database Management System 2', 'Bolneo, John Ernest Colin B.', '#4a6577'],
        ['CT 223A', 'Industrial Interface Design and Development 2', 'Lucas, Argel H.', '#5d6d42']
    ];
    subjects.forEach((s) => addSubject.run(...s));

    const addSlot = db.prepare('INSERT INTO schedule (subject_id, day, start_time, end_time, room) VALUES (?, ?, ?, ?, ?)');
    const slots = [
        [1, 'Monday', '10:00', '11:30', null],
        [2, 'Monday', '14:00', '15:30', 'Room 204'],
        [3, 'Tuesday', '07:00', '10:00', null],
        [4, 'Tuesday', '10:30', '12:00', null],
        [5, 'Tuesday', '12:30', '14:00', null],
        [2, 'Tuesday', '14:00', '15:30', null],
        [6, 'Tuesday', '16:00', '19:00', 'Room 6'],
        [7, 'Wednesday', '07:00', '08:30', 'Room 5'],
        [8, 'Wednesday', '13:00', '15:00', null],
        [9, 'Wednesday', '16:00', '19:00', null],
        [1, 'Thursday', '07:00', '08:30', 'Room 5'],
        [5, 'Thursday', '08:30', '10:00', null],
        [4, 'Thursday', '10:30', '12:00', null],
        [9, 'Thursday', '13:00', '15:00', null],
        [8, 'Thursday', '16:00', '19:00', null],
        [3, 'Friday', '13:00', '15:00', null]
    ];
    slots.forEach((s) => addSlot.run(...s));
}

// Starter class-fund entries
if (!db.prepare('SELECT COUNT(*) c FROM funds').get().c) {
    const students = db.prepare('SELECT id, name FROM students ORDER BY id').all();
    if (students.length) {
        const addFund = db.prepare(
            'INSERT INTO funds (date, description, type, amount, student_id) VALUES (?, ?, ?, ?, ?)'
        );
        for (const student of students) {
            addFund.run(daysAgo(30), `Class fund contribution – ${student.name}`, 'contribution', 150, student.id);
            addFund.run(daysAgo(10), `Second quarter contribution – ${student.name}`, 'contribution', 50, student.id);
        }
        addFund.run(daysAgo(27), 'Printer ink and bond paper', 'expense', 480, null);
        addFund.run(daysAgo(18), 'Classroom decorations', 'expense', 350, null);
        addFund.run(daysAgo(8), 'Group project materials', 'expense', 520, null);
    }
}

module.exports = db;

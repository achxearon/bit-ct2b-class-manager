![BIT-CT2B Class Manager](assets/banner.svg)

### BIT-CT2B Class Manager

A class mayor's desk for **BIT CT 2B** — the weekly schedule, attendance, recitation, assessments, scores, and class funds kept in one place.

Built for **class mayors**, not teachers or professors. It is the section's day-to-day record book: the roll, the timetable, the daily attendance, the recitation points, the quizzes and scores, and the class fund — without the group-chat archaeology.

### Live Preview

**https://achxearon.github.io/bit-ct2b-class-manager/**

[![Live](https://img.shields.io/badge/Live-GitHub_Pages-c03a1e?style=for-the-badge)](https://achxearon.github.io/bit-ct2b-class-manager/)
[![Node.js](https://img.shields.io/badge/Node.js-Express-2e6a4c?style=for-the-badge&logo=nodedotjs&logoColor=white)](#stack)
[![SQLite](https://img.shields.io/badge/SQLite-better--sqlite3-355e7c?style=for-the-badge&logo=sqlite&logoColor=white)](#stack)
[![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white)](#stack)
[![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white)](#stack)
[![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)](#stack)
[![Hosted on GitHub](https://img.shields.io/badge/Hosted_on-GitHub-181717?style=for-the-badge&logo=github&logoColor=white)](https://github.com/achxearon/bit-ct2b-class-manager)
[![Render](https://img.shields.io/badge/API-Render-46e3b7?style=for-the-badge&logo=render&logoColor=black)](#hosting)

## Stack

- **Server:** Node.js and Express 5, with session cookies and hashed passwords via `bcryptjs`.
- **Database:** SQLite through `better-sqlite3`; a single file, no external services.
- **Frontend:** Semantic HTML, modern CSS, and vanilla JavaScript with no build step.
- **Design:** A printed-register look — warm paper, ink rules, serif headings, mono labels, and a single vermilion accent.

## About the project

A class mayor spends the semester keeping the class organized: tracking who is present, recording recitation points, listing quizzes and activities, computing scores, and watching the class fund. Those records usually end up split across group chats, notebooks, and spreadsheets.

BIT-CT2B Class Manager puts them in one small web app that the mayor can open in a browser. It is not a school-wide system and does not replace official faculty records. It is a day-to-day record book for one section, owned by the class officers.

## Features

### Dashboard

A single overview of the class: number of students and subjects, assessment count, fund balance, today's timetable, attendance rate, and the latest recitation activity.

### Class Schedule

A weekly timetable for the section. Each slot stores the subject, day, start and end time, and room. The app warns about overlapping slots so the mayor cannot accidentally double-book a subject.

### Students

The official class roll for the section. Add, edit, search, and remove students. Student records are the base for attendance, recitation, and scores.

### Subjects

The subjects the section actually takes, including course code, full title, instructor, and a color tag used throughout the schedule and subject cards. The seed data follows the BIT CT 2B first-semester load.

### Attendance

Record daily attendance per subject as **present**, **late**, **absent**, or **excused**. The view summarizes each student's attendance rate and the class total for the selected date.

### Recitation

Award **+1** or **+2** recitation points with one click per student, then review the running totals and the full recitation log for each subject.

### Assessments

Create quizzes, exams, and activities with a maximum score, due date, and subject. Assessments are the container for class scores.

### Scores

Enter scores per student for any assessment. The summary view shows each student's totals and percentages for quizzes, exams, activities, and the subject overall.

### Class Funds

Track class contributions and expenses in Philippine pesos (₱). The ledger keeps a live total collected, total spent, and current balance, with a per-student contribution history.

Everything is stored in a single SQLite database on the server. There are no third-party services.

## Hosting

- **Frontend:** GitHub Pages, deployed from `public/` by a GitHub Actions workflow. The API address is set in `public/js/config.js`.
  - Live: https://achxearon.github.io/bit-ct2b-class-manager/
- **Backend:** Render web service (Node 22+), serving the REST API and SQLite database.
  - API: https://bit-ct2b-class-manager.onrender.com

On Render's free tier, the service sleeps when idle, so the first request can take about 50 seconds. The disk is also ephemeral: `data.db` resets on restart. To keep data, add a Render Disk at `/var/data` and set `DATA_DIR=/var/data`.

Cross-site sign-in requires `NODE_ENV=production` and `ALLOWED_ORIGINS` set to the Pages origin.

## Using the app as class mayor

1. **Start with the class roll.** Check the seeded students and replace them with the real section list.
2. **Check the subjects and schedule.** Confirm the course codes, instructors, and weekly time slots for the section.
3. **Record attendance daily.** Pick the subject and date, mark each student, and save.
4. **Award recitation points during class.** Open Recitation, select the subject, and tap +1 or +2 next to a student.
5. **Add assessments as they are announced.** Create the quiz, exam, or activity with its maximum score before encoding results.
6. **Encode scores after checking.** Use the Scores view to enter and review each student's result.
7. **Keep the fund ledger current.** Record every contribution and expense so the balance stays accurate.

## Project structure

```text
classroom-manager/
├── server.js            # Express server and REST API
├── db.js                # SQLite schema and demo data seeder
├── package.json
├── .github/
│   └── workflows/
│       └── pages.yml    # Deploys public/ to GitHub Pages
├── assets/
│   └── banner.svg       # README banner
└── public/
    ├── index.html       # Sign-in page
    ├── app.html         # Application shell
    ├── css/style.css    # All styles
    └── js/
        ├── config.js    # API base URL
        └── app.js       # Views, modals, and interactions
```

## API overview

| Method | Route | Purpose |
|---|---|---|
| POST | `/api/login` | Sign in with email and password |
| POST | `/api/autologin` | Sign in as the class mayor (demo convenience) |
| GET | `/api/me` | Current session user |
| POST | `/api/logout` | End the session |
| GET | `/api/dashboard` | Dashboard summary |
| GET/POST/PUT/DELETE | `/api/students` | Class roll |
| GET/POST/PUT/DELETE | `/api/subjects` | Subjects and instructors |
| GET/POST/DELETE | `/api/schedule` | Weekly timetable |
| GET/POST | `/api/attendance` | Daily attendance and summaries |
| GET/POST/DELETE | `/api/recitations` | Recitation points and totals |
| GET/POST/DELETE | `/api/assessments` | Quizzes, exams, and activities |
| GET | `/api/scores/summary` | Per-student score summary |
| POST | `/api/assessments/:id/scores` | Save scores for an assessment |
| GET/POST/DELETE | `/api/funds` | Contributions and expenses |

All routes except `POST /api/login` and `POST /api/autologin` require a signed-in session.

## Configuration

| Variable | Default | Effect |
|---|---|---|
| `PORT` | `3000` | Port the server listens on |
| `SESSION_SECRET` | built-in dev secret | Secret used to sign session cookies |
| `AUTOLOGIN` | on | Set to `off` in production to require the sign-in form |
| `DATA_DIR` | app folder | Directory for `data.db` (use a persistent disk path) |
| `NODE_ENV` | — | Set to `production` for cross-site secure cookies |
| `ALLOWED_ORIGINS` | — | Frontend origin allowed by CORS, e.g. `https://achxearon.github.io` (no path, no trailing slash) |

## Data notes

- Amounts are displayed in Philippine pesos (₱).
- Deleting a student or subject also removes its dependent attendance, recitation, assessment, and score records.
- On Render's free tier, data resets on restart unless a persistent disk is attached.
- `data.db`, WAL files, and `node_modules/` are ignored by Git. The app regenerates its database from `db.js`.

## License

ISC. Made as a class project for **BIT CT 2B**.

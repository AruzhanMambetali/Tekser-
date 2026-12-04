# RK2 — demo plan and who explains what

## 1. How to run (2 terminals)

```bash
cd backend  && mvn spring-boot:run           # API (Java 21, Spring Boot) → http://localhost:4000
cd frontend && npm install && npm run dev    # UI (React)                 → http://localhost:5173
```

If the folder path contains Cyrillic letters (e.g. `Documents\диплом`), `spring-boot:run` fails on Windows with
`ClassNotFoundException`. Use `mvn compile exec:java` instead — same server, started inside the Maven process.

Docker (one container): `docker compose up --build` → http://localhost:4000

Tests: `cd backend && mvn test` (14 JUnit tests).

## 2. Demo script (~5–6 minutes)

| # | Who | What to show |
|---|-----|--------------|
| 1 | Nurkamal | Login page: new logo, **light/dark theme**, **blue/red accent**, RU/EN — "each user adapts the interface". |
| 2 | Nurkamal | Login → **Sadykova Aigerim (student)**. Deadlines strip, KPIs, assignments grouped **by course → by module (RK1 / RK2 / final)**. Switch to *By deadline*, status chips, search. |
| 3 | Nurkamal | Open *Lab 3. REST API* → requirements + sandbox limits → submit a repository link (`https://github.com/aigerim/lab3`). |
| 4 | Aruzhan | While the live progress page runs: Spring Boot controllers, queue → worker thread pool → stages, polling, roles. |
| 5 | Akku | On the report: build/run/tests/metrics; sandbox limits (CPU, memory, time, no network); Dockerfile (3 stages) and docker-compose. Tip: a URL with `fail` → build error, `slow` → time limit. |
| 6 | Nurkamal | Log out → **Kasymov Erlan (instructor)**: 4 courses in 2 streams as cards → choose a course → choose a group (grouped by stream) → grading queue → **Save & next** → Gradebook. |
| 7 | Nurshat | `mvn test` output (14 tests), what is covered, docs. |

## 3. Why the interface is organised this way (supervisor's question)

Data hierarchy: **Stream (поток) → Group → Course → Block (module) → Assignment → Attempt**.

* **Student** thinks in *courses* and *deadlines*: two views — *By course* (each course split into
  "Module 1 · before RK1", "Module 2 · before RK2", "Final project") and *By deadline*. Upcoming deadlines
  are always on top; status chips answer "what do I need to do now?".
* **Instructor** teaches several courses to groups of different streams. The dashboard starts with
  **course cards** (students, active assignments, works to grade, next deadline). Every page has a
  **course + group switcher**, groups are grouped by stream. Grading queue is oldest-first and
  *Save & next* removes extra clicks. The **gradebook** shows students × assignments grouped by module.
* Groups are a filter, not separate pages: one assignment is given to several groups without copies.
* **Personalisation:** light/dark theme and blue/red accent (IITU colours), saved in the browser.

## 4. Talking points in English (each person ~1 minute)

**Aruzhan — Backend (Java).**
"The backend is written in Java 21 with Spring Boot. It is a REST API with three controllers:
authentication and catalog, the student side, and the instructor side. Domain objects are Java records:
Stream, Group, Course, Block, Assignment and Submission. When a student submits a ZIP or a Git link,
the controller validates it, creates a submission with status *queued* and gives it to the CheckWorker —
a thread pool that moves the check through stages: prepare, build, run, test, metrics, report.
An interceptor reads the user and enforces roles: a student sees only their own submissions,
grading endpoints are for instructors only. Errors are returned as JSON by a RestControllerAdvice.
Next step: Spring Data JPA with PostgreSQL and Spring Security with JWT."

**Nurkamal — Frontend.**
"The frontend is React + TypeScript built with Vite. It implements the screens of our Figma prototype for
two roles. We improved navigation: assignments are grouped by course and by module before RK1 and RK2;
the instructor has course cards, a course and group switcher grouped by stream, a grading queue and a
gradebook. Users can choose light or dark theme, blue or red accent, and Russian or English.
The layout is responsive for phones."

**Akku — ML & DevOps.**
"Student code is untrusted, so each check runs in an isolated container with limits: one CPU,
512 MB of memory, 120 seconds and no network. For RK2 the sandbox is simulated so the full flow can be
demonstrated; the Docker runner is the next milestone. The application is containerised with a
three-stage Dockerfile — Node builds the frontend, Maven builds the Spring Boot jar, and a small JRE
image runs it as a non-root user. docker-compose also prepares PostgreSQL and Redis. The metrics we
collect — time, memory, CPU, test results — are the dataset for the ML part: predicting failing projects
and detecting anomalies."

**Nurshat — QA & Documentation.**
"I wrote 14 automated API tests with JUnit 5 and Spring MockMvc: authentication, role-based access,
visibility of courses per group and per teacher, group filtering, URL and file-type validation,
the full submission pipeline, build-error handling, grade validation, the gradebook structure and deadline validation.
All tests pass. I also maintain the README, this demo plan and the architecture description."

## 5. What is real and what is simulated (be honest if asked)

| Part | Status |
|------|--------|
| UI for student and instructor, themes, RU/EN | working |
| REST API (Spring Boot), roles, validation, grading, gradebook, CSV export | working |
| Queue + stages + live status | working (in-process thread pool) |
| Building/running student code in Docker | **simulated** results — next milestone |
| Database | in-memory demo data — PostgreSQL next |
| Login | demo accounts — university SSO/JWT next |

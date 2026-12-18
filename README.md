<p align="center">
  <img src="./mobile/assets/logo/mascot-icon-1024.png" width="120" alt="RebyuIT mascot icon">
</p>

# RebyuIT

> An AI-powered interactive exam reviewer for BSIT students and faculty at Pangasinan State University – Asingan Campus.

![Expo](https://img.shields.io/badge/Expo-000020?style=for-the-badge&logo=expo&logoColor=white)
![React Native](https://img.shields.io/badge/React%20Native-61DAFB?style=for-the-badge&logo=react&logoColor=20232A)
![Node.js](https://img.shields.io/badge/Node.js%2024-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express%205-000000?style=for-the-badge&logo=express&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?style=for-the-badge&logo=postgresql&logoColor=white)

## Tech Stack

| Area | Technology |
| --- | --- |
| Mobile Client | Expo (`~57.0`), React Native (`0.86`), React 19, Expo Router (JavaScript/JSX) |
| UI & Styling | NativeWind 4 / Tailwind CSS 3, React Native Reanimated, Tabler Icons, bundled Geist Sans fonts |
| API Server | Node.js 24 (ESM), Express 5 |
| Document Extraction | `pdfjs-dist` (PDF) and `mammoth` (DOCX) inside an isolated Node child process |
| AI Generation | Google Gemini REST API (`gemini-3.5-flash-lite` default) and Groq SDK (`openai/gpt-oss-120b`) with automatic failover |
| Auth, Database & Storage | Supabase Auth, PostgreSQL (14 SQL migrations, RLS, PL/pgSQL RPCs), Supabase Storage (`modules` bucket) |
| Build & Hosting Targets | EAS Build (`mobile/eas.json`) for Android/iOS; Render Web Service documented for `server/` |

## Overview

RebyuIT turns uploaded PDF and DOCX course modules—or selected BSIT subjects and topics—into structured multiple-choice, true/false, and coding-syntax practice quizzes and technical-term flashcards. Every account is private for independent review: learners upload their own notes, review extracted sections before approving them for AI generation, complete server-graded study sessions, and track practice estimates and study streaks over time.

The repository contains two separate Node packages (`mobile/` and `server/`) backed by a Supabase project defined in `supabase/migrations/`.

## Features

- **Private Authentication & OTP Recovery:** Email/password sign-in and registration via Supabase Auth with persistent `AsyncStorage` sessions and 6-digit email OTP password recovery.
- **Course Module Upload & Sandboxed Extraction:** Uploads selectable-text PDF and DOCX files (up to 5 MiB) validated by MIME type and binary magic bytes (`%PDF-` and `PK\x03\x04`), then extracts text inside an isolated child process with page (100), character (200,000), timeout (30 s), and memory (384 MiB RSS) limits.
- **Extracted-Text Review & BSIT Labeling:** Preview extracted pages or paragraphs alongside extraction warnings, choose usable sections, tag modules using the bundled 31-subject PSU BSIT curriculum list, and approve or permanently delete modules with crash-safe cleanup recovery.
- **AI Quiz Generation with Citations & Provider Failover:** Generates 5-, 10-, or 20-question quizzes (`conceptual`, `true_false`, or `coding_syntax`) at `easy`, `medium`, or `hard` starting difficulty using strict JSON schemas. Validates verbatim source excerpts for module-based quizzes and automatically fails over between Google Gemini and Groq on rate limits (`429`), timeouts, `5xx` errors, or eligible invalid outputs.
- **Server-Graded Study Sessions:** Hides correct answers, explanations, and source excerpts during active sessions, grades submissions atomically in PostgreSQL, supports idempotent retries and session resume, and reveals full explanations and supporting excerpts after completion.
- **Technical-Term Flashcards:** Generates front/back flashcard decks from approved modules or topics, supports interactive card review, and records completed full-deck reviews toward daily study streaks.
- **Practice Estimates, Streaks & Reports:** Computes rolling topic accuracy over the latest 20 answers per topic (minimum 5 answers: `mastered` >= 80%, `proficient` 60–79%, `needs_practice` < 60%), surfaces weak-topic practice suggestions (< 60%), tracks timezone-aware study streaks, and renders an in-app performance report.

> [!NOTE]
> Practice estimates summarize recent recorded answers and do not certify formal examination readiness.

## Architecture

```mermaid
flowchart LR
    subgraph Client["Mobile Client (mobile/)"]
        App["Expo / React Native App"]
        LocalStore["AsyncStorage Session"]
        App <--> LocalStore
    end

    subgraph Server["API Server (server/)"]
        API["Express 5 REST API"]
        Worker["Extraction Child Process (PDF.js / Mammoth)"]
        API -->|Forks for PDF/DOCX| Worker
    end

    subgraph Supabase["Cloud Backend (Supabase)"]
        Auth["Supabase Auth"]
        DB[("PostgreSQL (RLS + RPCs)")]
        Bucket[("Storage (modules bucket)")]
    end

    subgraph AI["AI Providers"]
        Gemini["Google Gemini API"]
        Groq["Groq API"]
    end

    App -->|Sign in & OTP recovery| Auth
    App -->|HTTPS + Bearer JWT| API
    API -->|Verify JWT| Auth
    API -->|RLS reads & service-role RPCs| DB
    API -->|Upload / delete source files| Bucket
    API -->|Primary / fallback JSON generation| Gemini
    API -->|Primary / fallback JSON generation| Groq
```

- **Mobile client (`mobile/`):** Handles authentication directly with Supabase Auth and calls the Express API with the user's Bearer JWT for module uploads, quiz generation, active study sessions, flashcards, and progress reports.
- **Express API (`server/`):** Verifies every `/api/*` request with Supabase Auth, enforces single-process upload/generation admission and startup recovery, offloads PDF/DOCX parsing to a child process, coordinates Gemini/Groq generation and citation validation, and executes privileged database writes through PostgreSQL stored procedures.
- **Supabase (`supabase/migrations/`):** Stores profiles, labels, materials, quizzes, study sessions, and flashcards behind Row Level Security (RLS). Question answer keys and explanations are blocked from direct client access and returned only by the API after session completion.

For deeper endpoint contracts and system walkthroughs, see [docs/api.md](docs/api.md) and [docs/system-overview-e2e.md](docs/system-overview-e2e.md).

## Getting Started

### Prerequisites

- **Git**
- **Node.js 24** and **npm** (matches [`server/.node-version`](server/.node-version))
- **Supabase project** with Auth, PostgreSQL, and Storage enabled
- **AI provider key:** a Google Gemini API key, a Groq API key, or both (for automatic failover)
- **Android tooling (for native builds):** Android Studio, Android SDK, and compatible JDK for local `expo run:android` builds, or Expo Go (SDK 57) for limited preview

### Installation

Each app manages its own dependencies and `package-lock.json`; there is no root `package.json`.

```bash
git clone https://github.com/shanshan-3/ai-reviewer-app.git
cd ai-reviewer-app
npm ci --prefix mobile
npm ci --prefix server
```

### Database Setup

Apply the 14 SQL migrations in [`supabase/migrations/`](supabase/migrations/) in filename order (`0001_profiles_and_labels.sql` through `0015_flashcard_sets_and_reviews.sql`; there is no `0006` migration) in your development Supabase project's SQL Editor before starting the API server.

> [!WARNING]
> Do not rerun migrations that have already been applied to an existing database, and confirm your target project before running SQL against live data. The API server runs startup recovery against Supabase and exits if required migrations or credentials are missing.

For Supabase Auth settings (disabling email confirmation on registration, setting 6-digit Email OTP length, and configuring custom SMTP such as Brevo for recovery emails), follow [docs/installation.md](docs/installation.md#authentication-configuration).

### Configuration

Copy the environment templates in both subdirectories:

```bash
cp mobile/.env.example mobile/.env
cp server/.env.example server/.env
```

On Windows PowerShell:

```powershell
Copy-Item -LiteralPath mobile/.env.example -Destination mobile/.env
Copy-Item -LiteralPath server/.env.example -Destination server/.env
```

#### Mobile environment (`mobile/.env`)

```env
EXPO_PUBLIC_SUPABASE_URL=
EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
EXPO_PUBLIC_API_URL=
```

| Variable | Required | Scope | Purpose |
| --- | --- | --- | --- |
| `EXPO_PUBLIC_SUPABASE_URL` | Yes | Public client (build/runtime) | Supabase project URL used by the mobile client |
| `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Yes | Public client (build/runtime) | Supabase publishable/anon key |
| `EXPO_PUBLIC_API_URL` | Yes | Public client (build/runtime) | Express API base URL (use your PC's LAN IPv4 such as `http://192.168.x.x:3000` on a physical phone, or `http://10.0.2.2:3000` on the Android emulator) |

#### Server environment (`server/.env`)

```env
PORT=
SUPABASE_URL=
SUPABASE_PUBLISHABLE_KEY=
SUPABASE_SECRET_KEY=
AI_PRIMARY_PROVIDER=
GEMINI_API_KEY=
GEMINI_MODEL=
GROQ_API_KEY=
GROQ_MODEL=
```

| Variable | Required | Scope | Purpose |
| --- | --- | --- | --- |
| `PORT` | No (default `3000`) | Server config | HTTP port for Express (`0.0.0.0`) |
| `SUPABASE_URL` | Yes | Server config | Supabase project URL |
| `SUPABASE_PUBLISHABLE_KEY` | Yes | Server config | Used for user-scoped JWT verification and RLS reads |
| `SUPABASE_SECRET_KEY` | Yes | Server secret | Privileged service-role key for extraction writes, RPCs, and startup recovery |
| `AI_PRIMARY_PROVIDER` | No (default `gemini`, or `groq` if only Groq is configured) | Server config | Selects primary AI provider (`gemini` or `groq`) |
| `GEMINI_API_KEY` | Yes if Gemini is primary/fallback | Server secret | Google Gemini API key |
| `GEMINI_MODEL` | No (default `gemini-3.5-flash-lite`) | Server config | Gemini model identifier |
| `GROQ_API_KEY` | Yes if Groq is primary/fallback | Server secret | Groq API key |
| `GROQ_MODEL` | No | Server config | If set, must equal `openai/gpt-oss-120b` (enforced in `server/src/config/ai.js`) |

> [!CAUTION]
> Keep `SUPABASE_SECRET_KEY`, `GEMINI_API_KEY`, and `GROQ_API_KEY` exclusively on the server. Never prefix server secrets with `EXPO_PUBLIC_` or commit `.env` files.

### Run Locally

Open two terminals from the repository root.

**1. Start the API server:**

```bash
cd server
npm run dev
```

`npm run dev` loads `server/.env` via `node --env-file=.env --watch src/server.js` and listens on port `3000` by default. Verify liveness at `http://localhost:3000/health` (expected JSON: `{"status":"ok"}`).

**2. Start the mobile client:**

Build and install the Android development client (first run or after native dependency changes):

```bash
cd mobile
npm run android
```

On subsequent sessions with the dev client installed, start Metro:

```bash
cd mobile
npm start -- --dev-client
```

Optional targets defined in [`mobile/package.json`](mobile/package.json): `npm run ios`, `npm run web`, or `npm start -- --go` for a limited Expo Go preview.

## Project Structure

```text
ai-reviewer-app/
├── mobile/                        # Expo / React Native client (own package.json & lockfile)
│   ├── assets/                    # App icons, illustrations, and bundled Geist Sans fonts
│   ├── src/
│   │   ├── app/                   # Expo Router file-based screens
│   │   │   ├── (auth)/            # Login, registration, email recovery, OTP, set-password
│   │   │   └── (main)/            # Protected tabs (dashboard, quizzes, flashcards, profile),
│   │   │                          # module import/review, quiz sessions/results, report
│   │   ├── components/            # Reusable cards, pickers, motion primitives, UI controls
│   │   ├── lib/                   # Supabase client, API helpers, 31-subject BSIT curriculum, dates
│   │   └── providers/             # Auth session and toast context providers
│   ├── test/                      # Node test suite for study-date utilities
│   ├── app.json                   # Expo app config (RebyuIT, scheme, plugins, EAS project ID)
│   └── eas.json                   # EAS Build profiles (development, preview APK, production)
├── server/                        # Node.js 24 / Express 5 REST API (own package.json & lockfile)
│   ├── src/
│   │   ├── config/                # Supabase client factories and Gemini/Groq provider config
│   │   ├── controllers/           # Route controllers for profile, labels, materials, quizzes,
│   │   │                          # progress, and flashcards
│   │   ├── middleware/            # Bearer JWT auth guard and route error handlers
│   │   ├── models/                # Database queries and RPC wrappers
│   │   ├── routes/                # Express routers mounted under /api/*
│   │   ├── services/              # Extraction supervisor/worker, AI failover, grading, streaks,
│   │   │                          # practice estimates, and recommendations
│   │   ├── validation/            # Request, file header/magic-byte, and AI output validators
│   │   ├── app.js                 # Express app factory and route mounts
│   │   └── server.js              # Startup recovery and HTTP listener
│   └── .node-version              # Pinned Node major version (24)
├── supabase/
│   └── migrations/                # 14 PostgreSQL migrations (tables, RLS, Storage, RPCs)
├── docs/                          # Technical architecture, API contracts, installation, ADRs
├── AI_Powered_Reviewer_Overview.md # Project background and academic overview
└── GLOSSARY.md                    # Domain terminology (module, subject, study day, estimate)
```

## Usage

1. **Register or sign in** on the mobile app to create a private Supabase Auth account and profile.
2. **Import a course module** from the Dashboard by selecting a selectable-text PDF or DOCX file (max 5 MiB).
3. **Review and approve** the extracted text sections, select the corresponding BSIT subject, and approve usable sections to mark the module `ready`.
4. **Generate a quiz or flashcard deck** from an approved module or topic, selecting question modality (Multiple Choice, True/False, or Coding Syntax), length (5, 10, or 20), and starting difficulty.
5. **Complete study sessions** one question at a time; once finished, review your score, explanations, and cited excerpts, then check the Dashboard and Performance Report for study streaks and weak-topic suggestions.

## Testing and Quality Checks

No unified root test command is configured, and `server/package.json` does not define an automated test script. The following checks are present in the repository (documented from configuration; not executed as part of generating this README):

- **Mobile lint** (from `mobile/`):
  ```bash
  npm run lint
  ```
- **Mobile study-date unit tests** (from repository root, using Node's built-in test runner):
  ```bash
  node --test mobile/test/studyDate.test.mjs
  ```
- **API startup check:** start `server/` with `npm run dev` and verify `GET http://localhost:3000/health` returns HTTP `200` with `{"status":"ok"}`.

## Deployment

Live production deployments are not verified from this repository alone; the following targets are configured or documented in source:

- **Express API (`server/` — Render Web Service documented):** [`docs/installation.md`](docs/installation.md#render-backend-hosting-selected-deployment-pending) specifies a Render Node Web Service with Root Directory `server`, Build Command `npm ci`, Start Command `npm start`, and Health Check Path `/health` (Node 24 via `server/.node-version`). Keep the API to a **single instance** with no overlapping deploys: upload admission, generation cooldowns, and startup recovery use in-process locks.
- **Mobile Client (`mobile/` — EAS Build configured):** [`mobile/eas.json`](mobile/eas.json) defines `development` (internal dev client), `preview` (internal Android APK), and `production` (`autoIncrement: true`) build profiles. Update `EXPO_PUBLIC_API_URL` to your hosted HTTPS API URL before building a distributable APK.
- **Database (`supabase/migrations/`):** Apply pending migrations manually in the target Supabase project's SQL Editor before deploying backend code that depends on them.

## Security

- **Authentication & Isolation:** Every `/api/*` endpoint enforces Bearer JWT verification via [`server/src/middleware/authMiddleware.js`](server/src/middleware/authMiddleware.js). PostgreSQL tables and the private `modules` Storage bucket enforce owner-scoped RLS policies (`auth.uid()`).
- **Server-Side Answer Keys:** Direct client access to `quiz_questions` answer keys and explanations is denied by RLS; active sessions serve sanitized payloads (`getSafeQuestion`) and reveal keys/explanations only after session completion.
- **Isolated Document Parsing:** Uploads check declared MIME type, filename safety, 5 MiB limit, and binary magic bytes before running PDF/DOCX extraction inside a resource-bounded Node child process (`server/src/services/materialExtraction.js`).

## Documentation

- [docs/system-overview-e2e.md](docs/system-overview-e2e.md) — End-to-end architecture, workflow diagrams, and codebase walkthrough *(note: some historical figures such as SDK version and upload size limits in that doc predate current code; this README reflects current source)*
- [docs/api.md](docs/api.md) — REST API request/response contracts, error codes, and lifecycle rules
- [docs/installation.md](docs/installation.md) — Detailed Windows/Android setup, Brevo SMTP recovery configuration, migration notes, and troubleshooting
- [docs/adr/0001-private-independent-preparation.md](docs/adr/0001-private-independent-preparation.md) — Architecture decision record on private independent review and cascade module deletion
- [GLOSSARY.md](GLOSSARY.md) — Domain terminology definitions
- [AI_Powered_Reviewer_Overview.md](AI_Powered_Reviewer_Overview.md) — Original project background and problem statement

## License

No root `LICENSE` file is currently included in this repository. [`server/package.json`](server/package.json) declares `"license": "ISC"`, [`mobile/package.json`](mobile/package.json) is marked `"private": true` without a license field, and the bundled Geist Sans fonts are covered by the SIL Open Font License in [`mobile/assets/fonts/OFL.txt`](mobile/assets/fonts/OFL.txt).

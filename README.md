# HireAgent AI — Autonomous Job Search & Application Copilot

A full-stack job-search workspace that uses AI to analyze a candidate's resume, compare it with job descriptions, generate truthful tailored application drafts, and track applications.

## Features

- Email/password registration and login with HTTP-only JWT session cookies.
- Upload PDF, DOCX, or TXT resumes (5 MB limit).
- AI Profile Agent extracts skills, experience, and a factual summary.
- ATS score estimate with improvement tips, job-description keyword check, and companies hiring for the skills in your CV.
- Naukri-style profile sections with a completion percentage; skill suggestions read from your CV without AI.
- Live job search through the Adzuna API (set `ADZUNA_APP_ID` and `ADZUNA_APP_KEY`) with city and experience filters, recommendations and hiring companies. The experience filter reads the advert text, so it is approximate. Adzuna's free access covers personal job search; a commercial site needs their agreement.
- Add job descriptions manually and organize them in your workspace.
- AI Match Agent returns a 0–100 fit estimate, evidence-based reasons, and skill gaps.
- Generate a tailored cover letter and resume draft for each tracked job.
- Track applications through Saved, Applied, Interview, Offer, and Rejected, with notes and follow-up dates.
- Interview practice questions, editable saved drafts, and account settings.
- A CV stays saved if the AI service is unavailable; analyze it later from My profile.
- Optional `OPENAI_BASE_URL` for other OpenAI-compatible providers (see `.env.example`).
- User-scoped database queries; one user's records are not exposed to another user.
- Responsive dashboard and PostgreSQL persistence.

## Tech stack

Next.js App Router, React, TypeScript, Tailwind-free custom CSS, Prisma, PostgreSQL, OpenAI API, PDF Parse, Mammoth, JOSE, bcrypt.

## Requirements

- Node.js 20+
- Docker Desktop (or a PostgreSQL 16 database)
- OpenAI API key

## Run locally

1. Clone the repository:
   ```bash
   git clone https://github.com/YOUR_USERNAME/hireagent-ai.git
   cd hireagent-ai
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Create your environment file:
   ```bash
   cp .env.example .env
   ```
   Set `OPENAI_API_KEY` and replace `JWT_SECRET` with a long random secret.
4. Start PostgreSQL:
   ```bash
   docker compose up -d
   ```
5. Create the database schema:
   ```bash
   npx prisma generate
   npx prisma db push
   ```
6. Start the app:
   ```bash
   npm run dev
   ```
7. Open http://localhost:3000.

## Environment variables

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string |
| `OPENAI_API_KEY` | OpenAI API key used for profile extraction and generation |
| `OPENAI_MODEL` | Model name; defaults to `gpt-4o-mini` |
| `JWT_SECRET` | Secret used to sign session tokens |

## How to use

1. Create an account, then sign in.
2. Upload a CV under **Resume**.
3. Under **Jobs**, add a job description and click **Track job**.
4. Use **AI matching**, **CV and cover letters** and **Interview prep**.
5. Update progress in **Application tracker**.

## Important product behavior

- The application does not scrape job boards or submit applications automatically. This avoids unreliable scraping and keeps a human in control of every application.
- Generated content is a draft. Review it for accuracy before using it.
- Match scores are AI-generated estimates, not guarantees of hiring outcomes.
- Resume text is sent to the configured AI provider for analysis. Do not upload documents unless you are comfortable with that processing.
- Uploaded files are parsed in memory and their extracted text is stored in your account database. The original binary file is not retained by this app.

## API overview

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/auth/register` | Create account |
| POST | `/api/auth/login` | Sign in |
| GET | `/api/auth/me` | Current user |
| POST | `/api/auth/logout` | Sign out |
| GET/POST | `/api/profile` | Read or analyze resume |
| GET/POST | `/api/jobs` | List or create jobs |
| GET/POST | `/api/applications` | List or track applications |
| PATCH | `/api/applications/:id` | Update status or notes |
| POST | `/api/applications/:id/match` | AI match analysis |
| POST | `/api/applications/:id/cover-letter` | Generate cover letter |
| POST | `/api/applications/:id/tailor` | Generate tailored resume |

## Current scope and roadmap

This is a functional MVP. The next engineering milestones are:
- Add a dedicated NestJS service and BullMQ workers for background agent execution.
- Add more job sources through approved APIs.
- Add follow-up reminder notifications and analytics.
- Add pgvector embeddings and retrieval-augmented generation for larger resume/job knowledge bases.
- Add automated tests, rate limiting, email verification, password reset, audit logs, and production deployment configuration.

## Security checklist before public production use

This starter includes password hashing, HTTP-only cookies, ownership checks, input validation in key endpoints, and file-size/type checks. Before deploying to real users, add rate limiting, CSRF protections appropriate to your deployment, stronger request schemas on every endpoint, security headers, automated tests, monitoring, and a privacy/retention policy. Never commit `.env` or API keys.

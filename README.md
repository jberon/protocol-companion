<div align="center">

<img src="attached_assets/generated_images/minimalist_medical_logo_with_abstract_dna_helix.png" alt="Protocol Companion logo" width="96" />

# Protocol Companion

**IVF protocols, schedules, and patient communication in one place.**

Protocol Companion is a multi-tenant web app for fertility clinics. Clinics build treatment protocols once, turn them into day-by-day schedules for each patient, and see who is falling behind before it becomes a problem.

**Try it:** [the live app](https://protocol-companion.replit.app). Pick Patient, Nurse or Admin under Quick Demo Access.

![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)
![Express](https://img.shields.io/badge/Express-API-000000?logo=express&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Drizzle_ORM-4169E1?logo=postgresql&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?logo=tailwindcss&logoColor=white)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

<img src="docs/images/walkthrough.gif" alt="Walkthrough of the live demo: the sign-in screen with patient, nurse and admin demo access, the patient's daily medications and symptom log, the nurse's risk-ranked dashboard and patient detail, and the admin's protocol templates and builder" width="820" />

<sub>A 23-second walkthrough of the live demo, captured screen by screen.</sub>

</div>

---

## Why it exists

An IVF cycle involves dozens of injections, monitoring visits, and instructions over a few weeks, often with timing that changes from day to day. Patients juggle paper calendars and phone calls. Nurses learn about a missed dose after the fact. Protocol Companion gives each group the view they need:

| Role | What they get |
| --- | --- |
| **Patient** | A daily checklist of medications, appointments, and instructions. One tap to mark a task done or skipped, a symptom and wellbeing log, and a message thread with the care team. |
| **Nurse** | A dashboard of every active cycle, sorted by risk. Adherence history, symptom trends, and messages for each patient, plus one-click translation for patient messages. |
| **Admin** | A protocol builder with versioned templates, escalation rules, staff management, and clinic-wide adherence reports. |

The project started as a short brief to an AI coding agent. You can read it word for word in [`docs/original-brief.md`](docs/original-brief.md).

## Features

- **Protocol builder with versioning.** Draft a protocol (for example Antagonist, Long Lupron, or Frozen Embryo Transfer) and publish it as an immutable version. Cycles always point to the exact version a patient started on, so later edits never change an active treatment.
- **Automatic schedule generation.** Starting a cycle expands the protocol into dated tasks: medications, appointments, and instructions.
- **Adherence tracking.** Every task records whether it was completed, skipped, or missed, and when.
- **Risk scoring.** Each active cycle gets a 0–100 score with plain-language reasons:

  | Signal | Points |
  | --- | --- |
  | Missed medication | +15 each (max 45) |
  | Skipped task | +10 each (max 30) |
  | Latest wellbeing score of 4 or lower | +25 |
  | Severe or painful symptoms reported | +20 |

- **Escalation rules.** Clinics define triggers that flag risk, message the patient, or notify a nurse.
- **Symptom and wellbeing logging.** Patients report symptoms and a 1–10 wellbeing score; nurses see trends over the cycle.
- **Cycle-scoped messaging.** Each treatment cycle has its own conversation thread.
- **AI translation.** Nurses can translate messages into a patient's language with an OpenAI model.
- **English and Spanish interface.** Switch languages from the globe icon.
- **Multi-tenant by design.** Every query is scoped to the user's clinic, so clinics never see each other's data.

## How this was built

I'm an AI product leader, not a software engineer. I wrote the brief and made the product calls, and AI coding agents wrote the code on Replit. Claude helped prepare the repository for publishing.

- **The brief.** [`docs/original-brief.md`](docs/original-brief.md) is the brief I gave the agent, word for word.
- **The product calls.** Each role sees only what it needs: patients get today's checklist, nurses get every active cycle sorted by risk, and admins get the protocol builder. Demo dates move with the calendar, so a visitor always lands in an active cycle.
- **No claims it hasn't earned.** The sign-in page used to show HIPAA and SOC 2 badges. I had them taken off, because nothing here has been audited. [Security and compliance](#security-and-compliance) says what it does and doesn't do.
- **Not done yet:** automated tests.

## Quick start

### Requirements

- Node.js 20 or newer
- A PostgreSQL database
- Optional: an OpenAI-compatible API key for message translation

### Run it locally

```bash
git clone https://github.com/jberon/protocol-companion.git
cd protocol-companion
npm install

# Configure environment (see the table below)
export DATABASE_URL="postgres://user:password@localhost:5432/protocol_companion"

# Create the database tables
npm run db:push

# Start the dev server (API + client on one port)
npm run dev
```

Open **http://localhost:5000**. On first start, the server fills an empty database with a demo clinic.

### Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | Yes | PostgreSQL connection string |
| `AI_INTEGRATIONS_OPENAI_API_KEY` | No | API key for message translation. Without it, the translate endpoint returns `503`. |
| `AI_INTEGRATIONS_OPENAI_BASE_URL` | No | Base URL for an OpenAI-compatible API |
| `PORT` | No | Port to serve on (defaults to `5000`) |

## Demo data

When the database is empty, the server creates **Evergreen Fertility Center** with about three months of activity:

- 12 patients across active and completed cycles
- 3 protocol templates: Antagonist, Long Lupron, and Frozen Embryo Transfer
- Full medication schedules with realistic adherence (about 80% completed, 12% skipped, 8% missed)
- Symptom logs, wellbeing scores, and nurse–patient message history

On the sign-in page, use the **Quick Demo Access** cards, or sign in with any of these accounts. The password for all of them is `demo123`.

| Role | Username | Name |
| --- | --- | --- |
| Admin | `admin` | Dr. Sarah Chen |
| Nurse | `nurse1` | Emma Rodriguez |
| Nurse | `nurse2` | James Park |
| Patient | `patient1` … `patient12` | Emily Johnson, Lisa Martinez, … |

> These credentials exist for demonstration only. Change or remove them before any real deployment.

## Architecture

```mermaid
flowchart LR
    subgraph Browser
        P[Patient portal]
        N[Nurse dashboard]
        A[Admin console]
    end
    subgraph Server["Express API (/api/*)"]
        R[Routes + role checks]
        S[Storage layer]
        T[Translation]
    end
    DB[(PostgreSQL)]
    AI[(OpenAI-compatible API)]

    P & N & A -->|React Query| R
    R --> S --> DB
    R --> T --> AI
```

| Layer | Technology |
| --- | --- |
| Frontend | React 18, TypeScript, Vite, Wouter, TanStack Query, Framer Motion |
| UI | Tailwind CSS v4, shadcn/ui on Radix UI primitives |
| Backend | Node.js, Express, bcrypt |
| Data | PostgreSQL, Drizzle ORM, drizzle-zod, Drizzle Kit |
| Build | Vite (client), esbuild (server) |

### Data model

```mermaid
erDiagram
    CLINIC ||--o{ USER : employs
    CLINIC ||--o{ PROTOCOL : owns
    PROTOCOL ||--o{ PROTOCOL_VERSION : publishes
    USER ||--o{ PATIENT : "is (patient role)"
    PATIENT ||--o{ CYCLE : undergoes
    PROTOCOL_VERSION ||--o{ CYCLE : "used by"
    CYCLE ||--o{ SCHEDULE_ITEM : contains
    SCHEDULE_ITEM ||--o{ TASK_CONFIRMATION : "confirmed by"
    CYCLE ||--o{ SYMPTOM_LOG : records
    CYCLE ||--o{ MESSAGE : threads
    CLINIC ||--o{ ESCALATION_RULE : configures
    ESCALATION_RULE ||--o{ ESCALATION_EVENT : triggers
```

All tables are defined in [`shared/schema.ts`](shared/schema.ts) and shared by the client and server.

### Project structure

```
├── client/
│   └── src/
│       ├── pages/          # Patient, Nurse, Admin, ProtocolBuilder, RiskRules, Messaging, ...
│       ├── components/     # shadcn/ui components and the language switcher
│       └── lib/            # API client, auth context, queries, i18n
├── server/
│   ├── index.ts            # App entry point
│   ├── routes.ts           # REST API, risk scoring, translation
│   ├── storage.ts          # Database access layer
│   └── ensureDemoData.ts   # Seeds the demo clinic on an empty database
├── shared/
│   └── schema.ts           # Drizzle schema and Zod types
└── script/build.ts         # Production build
```

## API overview

All endpoints live under `/api` and return JSON. Authenticated requests are scoped to the caller's clinic.

| Area | Endpoints |
| --- | --- |
| Auth | `POST /auth/login`, `GET /auth/me` |
| Protocols | `GET/POST /protocols`, `GET/PUT /protocols/:id`, `GET/POST /protocols/:protocolId/versions` |
| Patients | `GET/POST /patients`, `GET /patients/:id`, `GET /patients/:patientId/cycles` |
| Cycles | `GET/POST /cycles`, `GET /cycles/:id`, `PUT /cycles/:id/status`, `GET /cycles/:cycleId/schedule` |
| Adherence | `PUT /schedule-items/:id/status`, `POST /task-confirmations` |
| Symptoms | `GET /cycles/:cycleId/symptoms`, `POST /symptom-logs` |
| Messaging | `GET /cycles/:cycleId/messages`, `POST /messages`, `POST /translate` |
| Clinic config | `GET/POST /scripts`, `GET/POST /escalation-rules`, `PUT/DELETE /escalation-rules/:id` |
| Nurse views | `GET /nurse/dashboard`, `GET /nurse/patient/:patientId` |

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the development server with hot reload |
| `npm run build` | Build the client and bundle the server into `dist/` |
| `npm start` | Run the production build |
| `npm run check` | Type-check the whole project |
| `npm run db:push` | Sync the Drizzle schema to the database |

## Deploying

1. Set `DATABASE_URL` (and the OpenAI variables if you want translation).
2. Run `npm run db:push` against the production database.
3. Run `npm run build`, then `npm start`.

The app also runs on [Replit](https://replit.com) with no extra setup.

## Security and compliance

Protocol Companion separates clinic data on every query, hashes passwords with bcrypt, and checks roles on both the client and the server. It is a reference implementation, **not a certified medical device and not audited for HIPAA or SOC 2**. Before using it with real patient data, add a security review, audit logging, encryption at rest, a business associate agreement with your hosting provider, and replace the demo accounts.

## Contributing

Issues and pull requests are welcome. Please run `npm run check` before opening a pull request, and keep changes scoped to one feature or fix.

## License

[MIT](LICENSE)

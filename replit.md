# Protocol Companion

## Overview

Protocol Companion is a multi-tenant web application designed for IVF clinics to manage patient treatment protocols, schedules, and communication. The system supports three user roles (Admin, Nurse, Patient) with clinic-level data isolation and provides features for protocol template management, cycle scheduling, symptom logging, risk scoring, and in-app messaging.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript, using Vite as the build tool
- **Routing**: Wouter for lightweight client-side routing
- **State Management**: TanStack React Query for server state, React context for auth state
- **UI Components**: shadcn/ui component library built on Radix UI primitives
- **Styling**: Tailwind CSS v4 with CSS variables for theming
- **Animations**: Framer Motion for page transitions and interactions

### Backend Architecture
- **Runtime**: Node.js with Express
- **API Pattern**: RESTful JSON API under `/api/*` routes
- **Authentication**: Session-based auth with bcrypt password hashing, custom header-based user context (`X-User-ID`, `X-Clinic-ID`, `X-User-Role`)
- **Build System**: esbuild for server bundling, Vite for client bundling

### Data Layer
- **Database**: PostgreSQL
- **ORM**: Drizzle ORM with drizzle-zod for schema validation
- **Schema Location**: `shared/schema.ts` contains all table definitions
- **Migrations**: Drizzle Kit with `db:push` command for schema synchronization

### Core Data Models
- **Clinics**: Multi-tenant root entity
- **Users**: Polymorphic (admin/nurse/patient roles) with clinic association
- **Protocols & ProtocolVersions**: Draft templates with immutable published snapshots
- **Patients & Cycles**: Patient records with treatment cycles referencing protocol versions
- **ScheduleItems**: Dated tasks generated from protocol templates
- **TaskConfirmations**: Patient responses (taken/skipped/missed)
- **SymptomLogs**: Patient-reported symptoms with severity
- **EscalationRules & EscalationEvents**: Clinic-configured triggers and logged events
- **Scripts**: Clinic-managed guidance content
- **Messages**: Cycle-scoped communication threads

### Project Structure
```
├── client/src/          # React frontend
│   ├── components/ui/   # shadcn/ui components
│   ├── pages/           # Route components
│   ├── lib/             # API client, auth, queries
│   └── hooks/           # Custom React hooks
├── server/              # Express backend
│   ├── routes.ts        # API route handlers
│   ├── storage.ts       # Database access layer
│   └── db.ts            # Database connection
├── shared/              # Shared types and schema
│   └── schema.ts        # Drizzle schema definitions
└── migrations/          # Database migrations
```

### Security Considerations
- Clinic ID isolation on all queries (multi-tenant data separation)
- Role-based route protection on frontend
- Password hashing with bcrypt
- All patient-facing content must reference versioned templates/scripts

## External Dependencies

### Database
- **PostgreSQL**: Primary data store, connection via `DATABASE_URL` environment variable
- **connect-pg-simple**: PostgreSQL session store

### Frontend Libraries
- **@tanstack/react-query**: Server state management
- **framer-motion**: Animation library
- **date-fns**: Date manipulation
- **wouter**: Routing
- **zod**: Runtime validation

### Backend Libraries
- **drizzle-orm**: Database ORM
- **bcrypt**: Password hashing
- **express-session**: Session management

### Development Tools
- **Vite**: Frontend dev server and bundler
- **esbuild**: Server bundler
- **drizzle-kit**: Schema migrations
- **TypeScript**: Type checking across all packages
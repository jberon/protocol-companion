# The original brief

This is the brief I gave the AI coding agent to build this project, word for word. I pasted it in on January 20, 2026. Only the layout has been converted to Markdown so that it reads cleanly here. No words were changed.

For what came of it, see the [README](../README.md).

---

Build a multi-tenant web app called “Protocol Companion” for IVF clinics. Tech stack: Next.js (TypeScript) + PostgreSQL + Prisma. Implement role-based auth (Admin, Nurse, Patient) and strict clinic_id data isolation.

Core flows:

1) Admin creates clinic, invites staff, configures office hours/disclaimer, and builds protocol templates with versioning. Publishing creates an immutable TemplateVersion snapshot.
2) Nurse creates patients and cycles, assigns a TemplateVersion and start date. System generates ScheduleItems (dated tasks) for the cycle.
3) Patient views “Today” tasks, receives reminders (SMS via Twilio OR email via SendGrid), and confirms tasks as Taken/Skipped with optional reason. Missed logic runs daily.
4) Patient logs symptoms (type + severity). EscalationRules (clinic-configured) trigger guidance text shown to patient and log EscalationEvents.
5) Nurse dashboard shows a “Today Risk List” ranking patients by deterministic risk scoring (missed tasks, severe symptoms, unacknowledged escalations, inactivity). Each row displays drivers. Nurse can click into patient cycle detail showing timeline, adherence, symptoms, escalation history, and messaging thread.
6) Messaging: patient and nurse can message within a cycle thread. Include message categories and canned replies sourced from clinic Scripts.
7) Audit logging for all key actions.

Non-negotiables:

- No medical advice generation. All guidance and scripts must come from clinic-configured content (Templates/Scripts/EscalationRules).
- Every instruction shown to a patient must reference a template/script version. Store versions immutably.
- Implement tests for schedule generation, escalation triggering, and risk scoring. Provide seed demo data.

Deliver:

- Responsive patient UI (Today, Schedule, Log Symptom, Scripts, Messages)
- Nurse UI (Risk List, Patient list, Patient detail, Inbox)
- Admin UI (Templates builder + publish, Scripts, Rules, Staff, Settings)
- Background jobs for reminders and daily risk scoring, idempotent.
- Clear README with setup steps and env vars.

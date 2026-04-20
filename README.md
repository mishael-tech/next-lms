# Next LMS (Secondary School)

Production-grade LMS skeleton built with **Next.js App Router**, **TypeScript**, **PostgreSQL**, and **Prisma**.

## Tech
- **Frontend**: Next.js App Router + TailwindCSS
- **Backend**: Route Handlers + Server Actions
- **Auth**: JWT + **HTTP-only cookies** (no NextAuth)
- **RBAC**: middleware path guards + server-side checks
- **ORM**: Prisma (Prisma 7 + Postgres adapter)

## Setup (local)

1) Install deps

```bash
npm install
```

2) Start local Postgres (Prisma)

```bash
npx prisma dev
```

3) Create DBs and sync schema

```bash
npm run db:create
npx prisma db push
```

4) Seed sample data

```bash
npm run db:seed
```

5) Run the app

```bash
npm run dev
```

Open `http://localhost:3000`.

## Demo accounts
- **Admin**: `admin@school.test` / `AdminPass123!`
- **Staff**: `teacher@school.test` / `StaffPass123!`
- **Cashier**: `cashier@school.test` / `CashierPass123!`
- **Student**: `student@school.test` / `StudentPass123!`

## Key features implemented
- **RBAC dashboards**: `/student`, `/staff`, `/cashier`, `/admin`
- **Fee gating**: student **results/exams** locked until payment is **APPROVED**
- **Online exams/tests**: timed, randomized questions, auto-submit on timeout, basic tab-switch detection
- **Payments**: student proof upload → cashier approve/reject → transaction logs
- **Academic grading rules**: CA max 30, Exam max 70, Total max 100, auto-grade (A/B/C/D/F)

## Project layout
- `src/server/*`: backend domain (auth, db, academics, payments, uploads, http utils)
- `src/app/*`: App Router pages + route handlers
- `prisma/schema.prisma`: database models
- `prisma/seed.ts`: sample seed data


# PayProof

PayProof helps college clubs review UPI payment screenshots for event registrations. This frontend includes the public landing and registration pages, organiser login, Events dashboard, create-event flow, and interactive review queue using mock data.

## Run locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Stack

- Next.js App Router and TypeScript
- Tailwind CSS 4
- shadcn/ui project configuration
- lucide-react icons
- Inter through `next/font`

## Landing page structure

- `src/app/page.tsx` — landing page composition
- `src/app/login/page.tsx` — organiser login screen with client-side mock validation
- `src/app/dashboard/page.tsx` — Events dashboard
- `src/app/dashboard/events/new/page.tsx` — create-event form with a live share preview
- `src/app/dashboard/[eventId]/page.tsx` — interactive organiser review queue
- `src/app/e/[slug]/page.tsx` — public student registration by event slug
- `src/app/dashboard/layout.tsx` and `src/components/dashboard/sidebar.tsx` — shared organiser navigation shell
- `src/app/globals.css` — design tokens, layout, and responsive styling
- `src/components/logo.tsx` — shared PayProof wordmark
- `src/components/landing/` — navbar, hero, queue preview, and steps
- `src/components/auth/` — login form and brand panel
- `src/components/dashboard/` — sidebar, dashboard cards, create form, review queue, status badges, and student preview
- `src/types/payproof.ts` — shared event, submission, extraction, and flag types
- `src/lib/data.ts` — mock data-access functions with TODOs for Supabase
- `src/lib/mock/` — static landing and dashboard data

The landing preview and dashboard sections are rendered from typed data arrays. Event, registration, and review-queue reads and mock mutations go through `src/lib/data.ts`, which Pratham can later replace with Supabase calls. Login and registration submissions are mock-only. Event creation and review decisions are not persisted across reloads. The review queue generates 312 deterministic submissions so the demo counts match the reference design.

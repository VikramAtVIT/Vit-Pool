# VIT-Pool implementation and handoff

## What is in the workspace

- Responsive commute dashboard with ride discovery, locality/time filters, ride offers, profile onboarding, safety tools, and personal impact views.
- OpenStreetMap/Leaflet map with Pune pickup hubs and route lines to VIT Pune, Bibwewadi.
- Prisma/PostgreSQL models for users, vehicles, commute routes, rides, bookings, messages, safety events, and pilot metrics.
- Next.js APIs for authentication, ride listings and matching, bookings, commute profiles, safety events, and pilot analytics.
- Authenticated Socket.IO rooms for ride chat, driver trip start, and opt-in live location updates.
- Repeatable demo seed data for campus accounts, rides, Pune localities, a commute profile, and pilot metrics.

The supplied commute research is shown as a baseline: 68% of students travel alone, ₹100 average daily cost, and 20 minutes average daily delay/wait. The dashboard also surfaces scheduling friction, empty seats, gate congestion, and late-travel safety.

## Local setup (Windows PowerShell)

Requirements: Node.js 20+, npm, and a running PostgreSQL instance.

1. From the project folder, install dependencies and create a local environment file if one does not already exist:

   ```powershell
   npm install
   Copy-Item .env.example .env
   ```

   If `.env` already exists, keep it and update only the required values. Set `DATABASE_URL` to your PostgreSQL database, and replace `JWT_SECRET` and `NEXTAUTH_SECRET` with different random secrets. One way to generate a secret is:

   ```powershell
   node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
   ```

2. Create and apply the initial Prisma migration, then generate the client:

   ```powershell
   npm run db:migrate -- --name init
   npm run db:generate
   ```

   For later schema changes, use a descriptive migration name, for example `npm run db:migrate -- --name add_trip_safety_events`.

3. Add repeatable local demo data:

   ```powershell
   npm run db:seed
   ```

   Demo sign-in uses a VIT-domain email and the password `password123`. Seeded rides and pilot metrics are illustrative development data, not live campus activity.

4. Start the custom Next.js + Socket.IO server:

   ```powershell
   npm run dev
   ```

   Open `http://localhost:3000`. To inspect or change database contents, use `npm run db:studio`.

5. Verify a production build and run it locally:

   ```powershell
   npm run lint
   npm run build
   npm start
   ```

   The existing workspace-wide ESLint run still has unused-variable and hook-dependency findings in untouched starter files (`src/app/api/leaderboard/route.ts`, `src/app/cab-share/page.tsx`, `src/app/rides/`, and `src/components/cab-share/`). Changed VIT-Pool implementation files can be checked directly with:

   ```powershell
   npx eslint server.js prisma/seed.ts src/components/dashboard.tsx src/components/pune-map.tsx src/components/ride-live-panel.tsx src/app/page.tsx src/app/api/analytics/route.ts src/app/api/bookings/route.ts src/app/api/commute-profile/route.ts src/app/api/matches/route.ts src/app/api/rides/route.ts src/app/api/rides/mine/route.ts src/app/api/safety/route.ts src/lib/auth.ts src/lib/prisma.ts
   ```

## API and live coordination

| Surface | Purpose |
|---|---|
| `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me` | VIT email-domain accounts and session |
| `GET /api/rides`, `GET /api/rides/mine`, `POST /api/rides`, `GET /api/matches` | Browse, offer, and score rides by locality and departure time |
| `GET/POST /api/bookings`, `PATCH /api/bookings` | Request seats and enforce booking state transitions/capacity |
| `GET/POST /api/commute-profile` | Store locality, schedule, waiting point, and daily cost |
| `POST /api/safety` | Persist SOS and safe-arrival check-in events |
| `GET /api/analytics` | Return baseline and pilot metrics |
| Socket.IO `ride:join`, `ride:message`, `ride:start`, `ride:location` | Authorized ride-room chat, trip start, and opt-in driver location |

Socket.IO reads the HTTP-only VIT-Pool session cookie, checks ride membership before joining, and permits location publishing only for the ride's driver after starting the trip. Browser geolocation requires explicit permission and can be stopped by the driver. Personal vehicle rides have no per-seat charge; third-party cab-share broadcasts keep their fare-split amount.

## Copilot / Antigravity division

**Copilot — implementation and integration**

- Own Prisma schema/migrations, seed data, matching and booking logic, APIs, authentication/session checks, and Socket.IO authorization.
- Own the functional React components and responsive layout, wire screens to APIs, and run schema, lint, and production-build checks.
- Keep this implementation plan and API/operational contract current as code changes.

**Antigravity — visual/product QA**

- Review the dashboard against phone, tablet, and desktop sizes; refine spacing, contrast, keyboard focus, and onboarding clarity without changing API contracts.
- Walk through ride search, ride offer, profile setup, safety check-in/SOS messaging, and impact reporting in a browser using seeded demo accounts.
- Return focused UX issues and screenshots/notes to Copilot; Copilot owns fixes and final build verification to avoid conflicting edits.

**Handoff gate:** Antigravity should begin after Copilot's local database is migrated and seeded. It should not create a second backend or duplicate the API/schema work.

## Production launch checklist

- Domain-checking `@vit.edu` is not proof of institutional affiliation. Add an institution-controlled email verification flow or approved SSO before opening access.
- SOS currently records an in-app event; it does not dispatch emergency services or campus security. Integrate and test an explicitly staffed escalation channel before presenting it as emergency response.
- Configure transactional email, rate limiting, monitoring, backups, and retention policies for profile, ride, message, and safety-event data.
- Review privacy/consent for location sharing and ensure sharing is limited to accepted/current rides under the institution's policy.
- OSM polylines connect hubs directly to campus; they are visual route indicators, not road-following navigation or travel-time estimates. Use a routing provider if turn-by-turn directions or ETAs are needed.
- Replace seeded demo metrics and sample rides with measured pilot data before reporting real operational impact.

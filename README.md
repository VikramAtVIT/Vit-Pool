# VIT-Pool

VIT-Pool helps VIT Pune students and staff coordinate affordable, trusted shared rides to the Bibwewadi & Kondhwa campus. The dashboard includes route matching, OSM pickup hubs, ride requests, live ride coordination, safety check-ins, and pilot impact reporting.

## Get started

See [IMPLEMENTATION-PLAN.md](./IMPLEMENTATION-PLAN.md) for environment setup, PostgreSQL migrations, demo seeding, and local run instructions. It also documents the Copilot/Antigravity work split and production-readiness follow-ups.

```powershell
npm install
npm run db:generate
npm run dev
```

The database must be configured and migrated before using database-backed features. Without rides in the database, the dashboard clearly labels its sample ride cards.

## Stack

- Next.js 15, React, TypeScript, Tailwind CSS, and Lucide
- PostgreSQL and Prisma
- Leaflet with OpenStreetMap tiles
- Socket.IO for authenticated ride chat and opt-in trip location sharing

The campus baseline metrics displayed in the dashboard (68% solo commutes, ₹100 average daily cost, and 20 minutes average wait) are the survey figures provided for this pilot.

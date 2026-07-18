# OmniCowork web app

Next.js UI over the OmniCowork server (REST + WS). All state lives
server-side now; `src/lib/store.tsx` is a thin snapshot+WS client.
Run the server first (`node apps/server/dist/index.js --demo`), then
`npm run dev` here (NEXT_PUBLIC_OC_API defaults to
http://localhost:4400).

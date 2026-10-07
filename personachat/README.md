# FableChat frontend

Next.js 16 App Router + React 19 + TypeScript frontend for the FableChat Supabase Edge Function.

```bash
pnpm install
copy .env.example .env.local
pnpm dev
```

The frontend runs at `http://localhost:3020`.

The Gemini key belongs in Supabase Edge Function Secrets, never in this directory's browser environment.

Supabase Auth sessions are persisted by the browser client. All routes except `/`, `/login`, and `/signup` require a signed-in user, and API calls include the user's access token for Edge Function and RLS enforcement.

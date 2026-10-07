# FableChat

FableChat is a private character studio for building characters, testing their voices in one-to-one conversations, and bringing several characters together in ensemble scenes. It is designed around a focused authoring flow: create a character, review its folio, then open a dialogue and keep the resulting story work in the account that created it.

## What is implemented

- Supabase email/password authentication and Google OAuth.
- Account-scoped characters, dialogues, messages, and ensembles protected by Supabase Row Level Security.
- Character library with search, starter templates, create/edit/review flow, copy/export actions, and delete controls.
- Character creation assistant with a four-step folio flow for basic information, cadence and tastes, backstory, and review.
- One-to-one character chat with prompt suggestions, streamed Gemini responses, conversation history, clear/delete actions, and transcript export.
- Ensemble workspace for creating a scene, selecting characters, starting a group dialogue, generating an automatic opening exchange, and interrupting generation.
- Ensemble and conversation deletion from the website, with data remaining isolated per signed-in account.
- A protected, read-only `/admin` overview in the local codebase for operational counts and Gemini status. Activating it remotely requires applying `supabase/migrations/20261005090000_add_admin_access.sql` and deploying the updated Edge Function.

## Stack

- Next.js 16 App Router, React 19, and TypeScript
- Tailwind CSS, Framer Motion, Lucide React, and React Markdown
- Supabase PostgreSQL and Supabase Auth
- Supabase Edge Functions with TypeScript/Deno
- Google Gemini through its OpenAI-compatible streaming endpoint

The former Python/FastAPI, SQLAlchemy, Psycopg, SQLite, and Vite setup is not part of the current runtime. The browser calls the `fablechat` Edge Function, which performs server-side database operations and Gemini requests.

## Architecture

```text
Next.js frontend (port 3020)
    |
    | HTTPS / Server-Sent Events
    v
Supabase Edge Function: fablechat
    |-- Supabase Auth + PostgreSQL + RLS
    `-- Google Gemini
```

## Configuration

Copy `personachat/.env.example` to `personachat/.env.local` and supply the browser-safe Supabase values:

```env
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=YOUR_PUBLISHABLE_KEY
```

Configure Gemini under **Supabase Dashboard > Edge Functions > Secrets**:

```env
GEMINI_API_KEY=your_google_ai_studio_key
GEMINI_MODEL=gemini-3.8-flash
API_URL=https://generativelanguage.googleapis.com/v1beta/openai/chat/completions
LLM_TIMEOUT=45
LLM_MAX_RETRIES=3
```

Keep Gemini and service-role credentials server-side. Never add `NEXT_PUBLIC_` to a secret because those variables are bundled into the browser.

## Authentication and data ownership

Email/password sign-up and sign-in use Supabase Auth. Google sign-in uses the Google provider configured in Supabase. The frontend only needs the public Supabase URL and publishable key; a Supabase secret/service-role key must never be placed in the frontend.

Every private record is associated with its author through RLS. Shared starter characters are read-only templates. A user signing into a different account sees that account's characters, conversations, messages, and ensembles only.

## Gemini streaming

The Edge Function streams assistant output over Server-Sent Events. It applies request timeouts, retry/backoff handling for transient Gemini failures, and friendly errors for the UI. The frontend renders incremental responses and keeps the session state updated when a request is interrupted or fails.

## Run locally

```bash
cd personachat
pnpm install
pnpm dev
```

Open [http://localhost:3020](http://localhost:3020). The frontend uses the configured `fablechat` Edge Function by default.

## Screens and UI direction

The first two images are GoArta reference screens used for the auth visual direction. The remaining images show the FableChat implementation and its main flows.

### Auth reference

![GoArta sign-in reference](docs/ui-screenshots/goarta-reference-sign-in.png)

![GoArta sign-up reference](docs/ui-screenshots/goarta-reference-sign-up.png)

### FableChat screens

![FableChat sign-in](docs/ui-screenshots/fablechat-sign-in.png)

![FableChat sign-up](docs/ui-screenshots/fablechat-sign-up.png)

![FableChat home](docs/ui-screenshots/fablechat-home.png)

![FableChat cast](docs/ui-screenshots/fablechat-cast.png)

![FableChat characters](docs/ui-screenshots/fablechat-characters.png)

![FableChat character forge](docs/ui-screenshots/fablechat-character-forge.png)

![FableChat ensembles](docs/ui-screenshots/fablechat-ensembles.png)

![FableChat empty chat](docs/ui-screenshots/fablechat-chat-empty.png)

![FableChat dialogue history](docs/ui-screenshots/fablechat-dialogue-history.png)

![FableChat populated chat](docs/ui-screenshots/fablechat-chat-populated.png)

## Edge Function and migrations

The Edge Function source is `supabase/functions/fablechat/index.ts`. Database changes live in `supabase/migrations`. The admin overview migration is intentionally kept as a deployable migration rather than being applied by the frontend.

## Build and checks

```bash
cd personachat
pnpm typecheck
pnpm build
```

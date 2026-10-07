# FableChat

> A private character studio for creating believable voices, exploring dialogue, and staging ensemble scenes.

FableChat gives authors a calm workspace for building characters and discovering how they respond. Create a character folio, refine its voice, open a private conversation, and bring multiple characters together when the scene calls for it.

## Product flow

```text
Sign in  →  Create a character  →  Refine the folio  →  Start a dialogue
                                      ↓
                              Add characters to an ensemble
```

## Features

### Character studio

- Browse starter characters or create a private character.
- Search characters by name, voice, or world.
- Build a four-step folio: basic information, cadence and tastes, backstory, and review.
- Edit, copy, export, chat with, or delete a character.

### Private dialogue

- Chat with a character using streamed Gemini responses.
- Start from suggested prompts or write a custom first line.
- Keep a dialogue history per account.
- Clear, export, or delete conversations.
- Interrupt an in-progress response without losing account isolation.

### Ensemble scenes

- Select characters for a shared scene.
- Generate an opening exchange automatically or guide the scene yourself.
- Interrupt generation when the scene takes an unexpected turn.
- Delete ensembles from the website.

### Accounts and privacy

- Email/password authentication and Google OAuth through Supabase Auth.
- Row Level Security keeps private characters, dialogues, messages, and ensembles scoped to their owner.
- Starter characters are shared read-only templates.
- A protected read-only `/admin` overview is included in the local codebase. Remote activation requires applying the admin migration and deploying the updated Edge Function.

## Technology

| Layer | Technology |
| --- | --- |
| Frontend | Next.js 16 App Router, React 19, TypeScript |
| UI | Tailwind CSS, Framer Motion, Lucide React, React Markdown |
| Authentication and database | Supabase Auth, PostgreSQL, Row Level Security |
| Backend | Supabase Edge Functions with TypeScript/Deno |
| AI | Google Gemini via the OpenAI-compatible streaming endpoint |
| Transport | HTTPS and Server-Sent Events |

The current runtime is Next.js + Supabase. The retired Python/FastAPI, SQLAlchemy, Psycopg, SQLite, and Vite files are not used by the application.

## Architecture

```text
┌──────────────────────────────┐
│ Next.js / React client       │
│ Auth, folios, chats, scenes  │
└──────────────┬───────────────┘
               │ HTTPS + SSE
               ▼
┌──────────────────────────────┐
│ Supabase Edge Function       │
│ auth checks + Gemini calls   │
└──────────────┬───────────────┘
               │
       ┌───────┴────────┐
       ▼                ▼
  PostgreSQL/RLS     Google Gemini
```

## Run locally

Requirements: Node.js, pnpm, and a configured Supabase project.

```bash
cd personachat
pnpm install
pnpm dev
```

Then open [http://localhost:3020](http://localhost:3020).

## Environment variables

Create `personachat/.env.local` from the example file:

```bash
cp personachat/.env.example personachat/.env.local
```

Add the browser-safe Supabase values:

```env
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=YOUR_PUBLISHABLE_KEY
```

Add Gemini values under **Supabase Dashboard → Edge Functions → Secrets**:

```env
GEMINI_API_KEY=your_google_ai_studio_key
GEMINI_MODEL=gemini-3.8-flash
API_URL=https://generativelanguage.googleapis.com/v1beta/openai/chat/completions
LLM_TIMEOUT=45
LLM_MAX_RETRIES=3
```

Never commit `personachat/.env.local`, a Gemini key, or a Supabase service-role key. Only the public Supabase URL and publishable key belong in the browser environment.

## Supabase structure

- `supabase/functions/fablechat/index.ts` — authenticated API and Gemini streaming function.
- `supabase/migrations/` — ownership, RLS, and admin migrations.
- `personachat/api.ts` — typed frontend API client.
- `personachat/components/AuthProvider.tsx` — session and user state.
- `personachat/components/StitchPages.tsx` — shared product UI and page flows.

## UI direction

The screenshots below document the main FableChat journey from authentication to character creation, ensemble scenes, and private dialogue.

<details open>
<summary>FableChat product screens</summary>

**Sign in** — Existing authors enter the studio with email/password or Google OAuth.

![FableChat sign-in](docs/ui-screenshots/fablechat-sign-in.png)

**Create an account** — New authors create a private workspace for their characters and conversations.

![FableChat sign-up](docs/ui-screenshots/fablechat-sign-up.png)

**Home** — The studio landing page introduces the character workflow and provides the primary creation entry point.

![FableChat home](docs/ui-screenshots/fablechat-home.png)

**Cast** — A curated cast view previews example characters and links into their dialogue.

![FableChat cast](docs/ui-screenshots/fablechat-cast.png)

**Character library** — Authors search, review, edit, chat with, export, or delete characters from their account.

![FableChat characters](docs/ui-screenshots/fablechat-characters.png)

**Character forge** — The guided creation flow collects a character's identity, voice, backstory, and final folio review.

![FableChat character forge](docs/ui-screenshots/fablechat-character-forge.png)

**Ensemble library** — Authors create shared scenes and bring multiple characters into one dialogue.

![FableChat ensembles](docs/ui-screenshots/fablechat-ensembles.png)

**Empty dialogue** — A new conversation presents starter prompts and a focused composer for the first line.

![FableChat empty chat](docs/ui-screenshots/fablechat-chat-empty.png)

**Dialogue history** — The conversation drawer keeps previous sessions available without leaving the chat.

![FableChat dialogue history](docs/ui-screenshots/fablechat-dialogue-history.png)

**Active dialogue** — Messages stream into the scene while the author continues guiding the character.

![FableChat populated chat](docs/ui-screenshots/fablechat-chat-populated.png)

</details>

## Quality checks

```bash
cd personachat
pnpm typecheck
pnpm build
```

## Repository

The active repository is [Throne32/Fablechat](https://github.com/Throne32/Fablechat). The application is currently run locally on port `3020`.

# Contributing

## Development setup

1. Install the Supabase CLI for local Edge Function development.
2. Copy `personachat/.env.example` to `personachat/.env.local`.
3. Copy `supabase/functions/.env.example` to `supabase/functions/.env` for local server-only secrets.
4. Install and run the frontend:

```bash
cd personachat
pnpm install
pnpm dev
```

## Project structure

- `personachat/` contains the React and TypeScript frontend.
- `supabase/functions/fablechat/` contains the TypeScript Edge Function.
- `supabase/config.toml` contains local function configuration.

Keep Gemini and other private credentials in Edge Function secrets. Never expose them through a `NEXT_PUBLIC_` variable.

Before submitting a change, run:

```bash
cd personachat
pnpm typecheck
pnpm build
```

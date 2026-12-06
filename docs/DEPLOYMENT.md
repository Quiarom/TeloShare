# Deployment and self-hosting

TeLoShare has two runtime parts:

1. the React/Vite client;
2. trusted server-side API routes that talk to Supabase Postgres and Storage with the service role.

The service role key must never be exposed to the browser or committed to git.

## Local full-stack development

Requirements: Node.js 22+, pnpm, Docker, Supabase CLI.

```bash
pnpm install
supabase start
supabase db reset
```

Create `.env` from the local Supabase values without committing it:

```bash
cp .env.example .env
# SUPABASE_URL=http://127.0.0.1:54321
# SUPABASE_SERVICE_ROLE_KEY=<local service role key from `supabase status`>
# WALLET_SESSION_SECRET=<random at least 32 characters>
```

Run and verify:

```bash
pnpm dev
pnpm test:smoke http://localhost:5173
```

The smoke test verifies real wallet challenge signing, session verification, text share creation/read/delete, wallet-gated file upload/download, and unauthenticated access denial.

## Hosted deployment: Vercel + Supabase

1. Create a Supabase project.
2. Link and push migrations:

   ```bash
   supabase link --project-ref <project-ref>
   supabase db push
   ```

3. Configure these Vercel environment variables:

   ```text
   SUPABASE_URL=https://<project-ref>.supabase.co
   SUPABASE_SERVICE_ROLE_KEY=<service-role-key>
   WALLET_SESSION_SECRET=<random at least 32 characters>
   DROP_STORE_BACKEND=supabase
   OBJECT_STORE_BACKEND=supabase
   VITE_SOLANA_RPC_URL=https://api.devnet.solana.com
   VITE_PROOFDROP_PROGRAM_ID=<optional deployed program id>
   ```

4. Deploy the repository to Vercel. The `/api` functions are server-side endpoints; the Vite client is built as the frontend.
5. Run the smoke test against the deployment:

   ```bash
   pnpm test:smoke https://<your-deployment>
   ```

## Docker self-hosted demo deployment

The Dockerfile packages the built client plus the local API middleware using `vite preview`. This is suitable for a self-hosted demo or small internal deployment, not yet a hardened high-traffic production runtime.

```bash
cp .env.example .env
# fill WALLET_SESSION_SECRET; the example selects sqlite/filesystem for simple self-hosting
docker compose up --build
```

Compose forwards `VITE_SOLANA_RPC_URL` and `VITE_PROOFDROP_PROGRAM_ID` as Docker build arguments because Vite embeds public client configuration at build time.

The compose port is bound to localhost by default because wallet bearer tokens and private content must not be exposed over plain HTTP on a LAN. Put the service behind a TLS-terminating reverse proxy before exposing it beyond the host.

Open `http://localhost:4173`. With the provided `.env.example`, Compose persists SQLite metadata and object files in the `teloshare-data` volume. If backend variables are omitted, Compose falls back to the Supabase adapters for compatibility with existing deployments; set `DROP_STORE_BACKEND=sqlite` and `OBJECT_STORE_BACKEND=filesystem` explicitly for the simple self-hosted mode.

For a fully local Supabase dependency, run the Supabase local stack separately and use `SUPABASE_URL=http://host.docker.internal:54321` in the `.env` consumed by Docker Compose. The compose file maps `host.docker.internal` on Linux and defaults `PUBLIC_SUPABASE_URL` to `http://127.0.0.1:54321` so signed upload/download URLs returned to browsers remain reachable outside the container. Hosted Supabase URLs work without that special case.

## Operational notes

- Apply migrations before starting the app.
- Rotate `WALLET_SESSION_SECRET` to invalidate all existing wallet sessions.
- Back up both Postgres and Supabase Storage objects.
- Current known production gaps are documented in `SECURITY.md`: no E2E encryption, no session revocation before expiry, no malware scanning, and no distributed rate limiting across all endpoints.

# Deployment and self-hosting

TeLoShare has two runtime parts:

1. the React/Vite client;
2. trusted server-side API routes that use a `DropStore` metadata adapter and an `ObjectStore` file adapter.

The simple default is SQLite metadata plus filesystem object storage. Supabase Postgres/Storage remains available as an optional managed adapter; its service role key must never be exposed to the browser or committed to git.

## Local full-stack development

Requirements: Node.js 22+ and pnpm.

```bash
pnpm install
cp .env.example .env
# Set WALLET_SESSION_SECRET to a random value of at least 32 characters.
# The example uses DROP_STORE_BACKEND=sqlite and OBJECT_STORE_BACKEND=filesystem.
pnpm dev
```

Run and verify:

```bash
pnpm test:smoke http://localhost:5173
```

For the optional local Supabase adapter, also install Docker and Supabase CLI, then run `supabase start && supabase db reset`, fill `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`, and set both backend variables to `supabase`.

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


## VPS deployment with Caddy HTTPS

The optional `public` Compose profile adds Caddy in front of the app. Caddy terminates TLS, redirects HTTP to HTTPS, forwards the correct proxy headers and keeps the app itself bound to localhost.

1. Point the VPS DNS `A` record at the server and open only ports 22, 80 and 443. Do not publish an `AAAA` record unless you configure native Docker IPv6 networking; the default Compose binding is intentionally IPv4-only so Docker does not collapse IPv6 clients behind a shared proxy address.
2. Configure `.env` with at least:

   ```bash
   WALLET_SESSION_SECRET=<random at least 32 characters>
   DROP_STORE_BACKEND=sqlite
   OBJECT_STORE_BACKEND=filesystem
   TELOSHARE_DOMAIN=share.example.com
   ```

3. Build and start the public stack:

   ```bash
   docker compose --profile public up -d --build
   ```

4. Verify HTTPS and the API contract:

   ```bash
   curl https://share.example.com/api/health
   pnpm test:smoke https://share.example.com
   ```

Caddy stores certificate state in the `caddy-data` and `caddy-config` volumes. Application metadata and uploaded objects remain in the `teloshare-data` volume under `/data`.

For a fully local Supabase dependency, run the Supabase local stack separately and use `SUPABASE_URL=http://host.docker.internal:54321` in the `.env` consumed by Docker Compose. The compose file maps `host.docker.internal` on Linux and defaults `PUBLIC_SUPABASE_URL` to `http://127.0.0.1:54321` so signed upload/download URLs returned to browsers remain reachable outside the container. Hosted Supabase URLs work without that special case.


## Self-hosted backup and restore

For the simple SQLite + filesystem mode, use the repository scripts on the VPS:

```bash
# Create a timestamped archive; default output directory is ./backups
./scripts/backup-selfhost.sh backups

# Restore is destructive and briefly stops the app
./scripts/restore-selfhost.sh backups/teloshare-selfhost-<timestamp>.tar.gz --yes
```

The backup script briefly stops the app and archives the quiescent `/data` volume instead of copying files while the service is writing. Archives are created with owner-only permissions because they can contain private share metadata and files. Store backups off the VPS as well; a cron entry alone does not protect against host loss. Test restores before relying on them.

These scripts are only for the simple self-hosted adapter pair with `FILE_STORAGE_ROOT` as a normal directory inside `/data`. With Supabase or managed Postgres/S3 adapters, or an object root mounted outside `/data` or as a nested mount inside it, use that provider/mount's backup/export mechanisms instead.

## Operational notes

- Apply migrations before starting the app when using the Supabase adapter. SQLite initializes its local schema automatically.
- Rotate `WALLET_SESSION_SECRET` to invalidate all existing wallet sessions.
- Compose caps json-file logs at 10 MB per file with 3 rotated files per service.
- Point uptime monitoring at `/api/health`; it verifies that the configured metadata store can answer a query, not just that the static frontend serves.
- Long-lived Docker/self-hosted preview processes scan for expired drops every 15 minutes by default and delete both stored objects and metadata. File/image deletion waits one signed-upload lifetime after expiry (15 minutes for filesystem, 2 hours for Supabase) so an upload already signed before expiry cannot create an orphaned object. Tune with `EXPIRED_CLEANUP_INTERVAL_MS` or set it to `0` to disable the in-process scan.
- For hosted/serverless deployments, set `CRON_SECRET` or `CLEANUP_CRON_SECRET` to a random 32+ character value and schedule a request to `/api/cron/cleanup` with `Authorization: Bearer <secret>`. Vercel Cron can use the standard `CRON_SECRET`; without a secret the endpoint returns 404.
- Back up the `teloshare-data` volume with `scripts/backup-selfhost.sh` in SQLite/filesystem mode, or use provider backups for Postgres/Supabase/S3 adapters.
- Current known production gaps are documented in `SECURITY.md`: metadata visibility, no malware scanning, and no distributed rate limiting across all endpoints.

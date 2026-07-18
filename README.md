# Te Lo Share

**Comparte por link. Abre con wallet.**

Te Lo Share es una herramienta web para mandar texto, código, imágenes o archivos en un link. El share puede ser público o abrirse solo con una wallet específica.

La prueba en Solana existe como feature adicional para casos donde importa dejar constancia. No es el gancho principal.

## Estado actual

MVP demo-ready para Solana Vibe Bootcamp.

Funciona en dos modos:

- **Modo base**: crear shares, copiar links, abrir contenido, usar acceso por wallet, ver Mis shares, Recibidos y Detalles del share.
- **Modo con prueba en Solana**: si el programa Anchor está desplegado, los detalles pueden mostrar una transacción en devnet.

Si el programa no está desplegado o `VITE_PROOFDROP_PROGRAM_ID` está vacío, la app sigue funcionando con fallback.

## Qué hace

- Crea shares con texto, código, imágenes o archivos pequeños.
- Genera un link para compartir en cualquier app.
- Permite acceso público o solo con wallet.
- Calcula SHA-256 del contenido en el navegador.
- Muestra Mis shares y Recibidos.
- Muestra Detalles del share: remitente, destinatario, estado, fecha, hash y transacción si existe.

## Qué no es

- No es Google Drive.
- No es Telegram.
- No es LocalSend P2P real todavía.
- No es marketplace.
- No promete seguridad perfecta ni privacidad absoluta en el MVP.

## Stack

- Vite, React, TypeScript
- Tailwind CSS
- Solana Wallet Adapter, Phantom en devnet
- Supabase DB y Storage
- Anchor program para prueba opcional
- Playwright para E2E

## Rutas

| Ruta | Uso |
| --- | --- |
| `/` | Landing |
| `/create` | Crear share |
| `/drop/:dropId` | Abrir share |
| `/receipt/:dropId` | Ver detalles del share |
| `/dashboard` | Mis shares |
| `/inbox` | Recibidos |

## Arquitectura

Regla central: **contenido fuera de Solana**.

La app no guarda archivos completos en blockchain. Solana solo guarda o referencia prueba: remitente, destinatario opcional, hash del contenido, modo de acceso, timestamp, estado y transacción.

Tabla principal: `drops`.

Campos relevantes:

- `id`
- `title`
- `description`
- `content_type`: `text | image | file`
- `access_mode`: `public | wallet | email`
- `sender_wallet`
- `recipient_wallet`
- `recipient_email`
- `content_hash`
- `text_content`
- `storage_path`
- `file_name`
- `file_size`
- `status`: `active | opened | expired`
- `expires_at`
- `solana_tx`
- `created_at`
- `opened_at`

Migrations:

- `supabase/migrations/1780097341-create_drops_table.sql`
- `supabase/migrations/1780097783-create_drops_storage_bucket.sql`

## Seguridad MVP

El acceso por wallet del MVP usa header `x-wallet-address` desde el cliente. Sirve para demo, no para producción.

Producción debe verificar firma de wallet en una Edge Function, emitir JWT corto y hacer que RLS dependa de claims verificados.

## Variables de entorno

```bash
cp .env.example .env
```

```bash
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
VITE_SOLANA_RPC_URL=https://api.devnet.solana.com
VITE_PROOFDROP_PROGRAM_ID=
```

`VITE_PROOFDROP_PROGRAM_ID` puede quedar vacío para modo base.

## Setup local

```bash
pnpm install
supabase link --project-ref <project-ref>
supabase db push
pnpm dev
```

Abrir:

```text
http://localhost:5173
```

## Scripts

```bash
pnpm dev
pnpm build
pnpm lint
pnpm preview
pnpm test:e2e
pnpm test:e2e:ui
pnpm test:e2e:report
```

## Programa Anchor

Ruta técnica:

```text
programs/proof_drop
```

Deploy devnet:

```bash
bash scripts/deploy.sh
```

Después del deploy:

1. Copiar program ID a `VITE_PROOFDROP_PROGRAM_ID`.
2. Reiniciar frontend.
3. Crear un share y confirmar que Detalles muestra transacción.

## Demo sugerida

Ver `docs/DEMO.md`.

Flujo corto:

1. Abrir Te Lo Share.
2. Conectar wallet.
3. Crear un share público de texto.
4. Copiar y abrir link.
5. Crear share de archivo solo con wallet.
6. Probar bloqueo con wallet incorrecta o sin wallet.
7. Abrir con wallet correcta.
8. Mostrar Detalles del share como feature secundaria.

## Specs Driven Development (SDD)

Plan de evolución de MVP a SaaS en:

- `docs/sdd/README.md`
- `docs/sdd/template-spec.md`
- `docs/sdd/specs/spec-0-product-strategy-icp.md`
- `docs/sdd/specs/spec-1-trust-security-core.md`
- `docs/sdd/roadmap.md`
- `docs/sdd/competitors-oss-benchmark.md`

## Deploy

Frontend (Vercel u hosting estático):

```bash
pnpm build
# Subir dist/ al hosting estático elegido (Vercel, Netlify, Cloudflare Pages).
# Configurar variables de entorno en el dashboard del hosting:
#   VITE_SUPABASE_URL
#   VITE_SUPABASE_ANON_KEY
#   VITE_SOLANA_RPC_URL
#   VITE_PROOFDROP_PROGRAM_ID   (opcional)
```

Anchor (devnet, opcional):

```bash
bash scripts/deploy.sh
# Copiar el program ID retornado a VITE_PROOFDROP_PROGRAM_ID y redeploy del front.
```

Supabase:

```bash
supabase link --project-ref <project-ref>
supabase db push
```

## Limitaciones conocidas

- Auth por wallet vía header `x-wallet-address` — solo demo, no producción.
- Anchor program opcional; sin deploy, la app corre en modo base y la prueba on-chain queda en pending.
- E2E lint actual tiene warnings y errores menores en componentes shadcn/ui vendored.
- Bundle no está code-splitted (chunk > 500 kB) — aceptable para demo, optimizar para producción.

## Próximos pasos

- Verificación server-side con firma de wallet + JWT.
- Code splitting del bundle.
- E2E completo en CI.

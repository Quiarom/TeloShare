# Te Lo Share — Demo de 90 segundos

Guion cronometrado para grabar en una toma. Total objetivo: **90 s**.

## Setup previo

- Phantom en devnet con saldo mínimo (para fees opcionales).
- Segunda wallet (Phantom secundaria o Solflare) lista para probar acceso bloqueado.
- App corriendo: `pnpm dev` → `http://localhost:5173`.
- Archivo liviano (imagen o PDF < 5 MB) preparado.
- Snippet corto en portapapeles (5–8 líneas de código).

## Guion (90 s)

### [0:00–0:08] Hook (8 s)

> "Mandamos archivos por WhatsApp, Telegram y Discord. Después nadie sabe cuál era el link bueno. **Te Lo Share** convierte cualquier cosa en un link que solo abre la wallet correcta."

### [0:08–0:18] Landing + conectar (10 s)

- Abrir `/`.
- Señalar slogan: **"Comparte por link. Abre con wallet."**
- Click **Conectar wallet** → aprobar Phantom.

### [0:18–0:40] Crear share wallet-gated (22 s) — flujo principal

- `/create`.
- Título: "Entrega final hackathon".
- Tipo: **Archivo** → subir el PDF/imagen.
- Acceso: **Solo con wallet** (default).
- Pegar la wallet de la segunda Phantom.
- Click **Crear share**.
- Mostrar pantalla de éxito + huella SHA-256.
- Click **Copiar link**.

### [0:40–0:55] Bloqueo + apertura (15 s) — payoff wallet-gate

- Abrir el link en ventana incógnito (sin wallet) o con wallet incorrecta.
- Mostrar: **"Wallet requerida"**.
- Cambiar a la wallet destinataria correcta.
- Recargar → contenido visible + botón **Descargar**.

### [0:55–1:15] Detalles + prueba en Solana (20 s) — secundario

- Click **Ver detalles** (`/receipt/:id`).
- Mostrar: remitente, destinatario, huella SHA-256.
- Si el program está desplegado: mostrar link a Solana Explorer.
- Si no: la sección de pending aparece y el share sigue funcionando — la prueba on-chain es respaldo, no fricción.

### [1:15–1:25] Share público rápido (10 s) — cobertura del segundo flujo

- Volver a `/create` → modo **Texto** → pegar snippet → acceso **Link público** → crear → copiar link.
- "Cuando es rápido y no importa quién entra, también sirve como link plano."

### [1:25–1:30] Cierre (5 s)

> "Un link limpio cuando alcanza. Wallet gate cuando importa. Prueba on-chain cuando suma."

## Demo blockers — verificar antes de grabar

1. `.env.example` debe existir con las 4 vars (verificar a mano — denegado por permisos del agent).
2. `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` cargadas y migrations aplicadas (`supabase db push`).
3. `VITE_PROOFDROP_PROGRAM_ID` puede quedar vacío — la pantalla de detalles muestra pending sin crashear.
4. Hacer un dry-run del flujo wallet-gated 1 vez antes de grabar para precargar cachés.

## Fallbacks en cámara

- Si la subida del archivo falla: cambiar a modo **Texto** con el snippet del portapapeles.
- Si Phantom secundaria no carga: usar la misma wallet y mostrar solo el flujo público + detalles.
- Si Solana Explorer tarda: enfocar la huella SHA-256 — es el valor demostrable sin depender de red.

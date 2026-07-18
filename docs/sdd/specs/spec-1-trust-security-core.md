# Spec 1 — Trust & Security Core

## 1) Contexto
El MVP usa `x-wallet-address` desde cliente para RLS y tiene políticas de storage amplias. Para SaaS esto es insuficiente en autenticación, autorización y auditoría.

## 2) Objetivos y No Objetivos
### Objetivos
- Migrar de identidad por header cliente a autenticación verificable server-side.
- Implementar autorización por recurso y por actor.
- Endurecer carga/lectura de archivos.
- Definir base de auditoría y eventos de seguridad.

### No Objetivos
- Completar RBAC avanzado multi-workspace (Spec 2/3).
- Completar cumplimiento formal (SOC2/ISO) en esta fase.

## 3) Requisitos
### Requisitos funcionales
- [ ] Flujo wallet challenge/response con firma y nonce de un solo uso.
- [ ] Emisión de token corto (sesión) con claims verificadas.
- [ ] Policies de acceso basadas en claims server-side (no header manipulable).
- [ ] Revocación de shares y expiración efectiva.
- [ ] Registro auditable de eventos críticos (create/open/revoke/auth fail).

### Requisitos no funcionales
- [ ] OWASP ASVS target definido y checklist operativo.
- [ ] Principio de mínimo privilegio en DB y storage.
- [ ] Rate limiting y protección básica anti abuso.
- [ ] Trazabilidad de seguridad (logs estructurados + correlation id).

## 4) Diseño de solución (alto nivel)
### Autenticación wallet
1. Cliente solicita challenge.
2. Backend emite nonce + TTL.
3. Wallet firma challenge.
4. Backend valida firma/nonce/TTL y emite token corto.

### Autorización
- Validación centralizada en backend/BFF por recurso:
  - owner
  - recipient permitido
  - público no expirado
- RLS alineada a claims verificadas y contexto de sesión.

### Storage security
- Upload con reglas estrictas de tipo y tamaño.
- Antivirus/malware scanning async previo a disponibilidad pública.
- Signed URLs de corta duración y scopes mínimos.

### Auditoría
- Eventos: auth_success, auth_fail, share_created, share_opened, share_revoked, access_denied.
- Conservación y consulta para debugging y compliance futuro.

## 5) Criterios de aceptación
- [ ] No existe dependencia de `x-wallet-address` cliente para autorización crítica.
- [ ] Flujo de firma wallet bloquea replay attacks.
- [ ] Lectura de objetos storage respeta permisos por share.
- [ ] Revocar/expirar share impide acceso inmediato.
- [ ] Threat model inicial documentado y riesgos críticos mitigados.

## 6) Riesgos y mitigaciones
- Riesgo: fricción extra en login wallet.
  - Mitigación: token corto con renovación silenciosa y UX clara.
- Riesgo: scanning de archivos aumenta latencia de publicación.
  - Mitigación: estado "processing" + notificación al estar disponible.
- Riesgo: migración rompe flujos existentes.
  - Mitigación: rollout gradual con feature flags.

## 7) Métricas de éxito
- % accesos autorizados correctamente vs denegaciones esperadas.
- Tiempo medio de autenticación wallet.
- % shares bloqueados correctamente tras revocación/expiración.
- Incidentes de acceso no autorizado (objetivo: 0).

## 8) Plan de entrega
- Fase 1: threat model + diseño auth + token model.
- Fase 2: implementación auth/authorization + migration path.
- Fase 3: storage hardening + audit events + rollout.

## 9) Validación
- Pruebas de seguridad sobre auth, replay, IDOR, expiración.
- Pruebas de regresión de flujos create/open/receipt/dashboard.
- Validación de RLS con matrices de actor/permiso.

## 10) Entregables
- Threat model v1.
- Security architecture note.
- Matriz de permisos y casos de prueba.
- Checklist OWASP ASVS aplicado.

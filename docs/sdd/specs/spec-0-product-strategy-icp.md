# Spec 0 — Product Strategy & ICP

## 1) Contexto
Te Lo Share resuelve envío rápido de contenido por link con acceso público o wallet-gated y prueba criptográfica opcional. Hoy el producto comunica valor MVP/hackathon y requiere consolidar posicionamiento SaaS.

## 2) Objetivos y No Objetivos
### Objetivos
- Definir ICP principal y secundarios.
- Definir jobs-to-be-done prioritarios.
- Definir propuesta de valor SaaS y hipótesis de pricing.
- Definir roadmap priorizado por impacto/riesgo.

### No Objetivos
- Implementar arquitectura backend.
- Implementar billing o auth en esta spec.

## 3) Requisitos
### Requisitos funcionales
- [ ] Documento de ICP con segmentación por perfil, dolor y frecuencia.
- [ ] JTBD con top 3 casos de uso por segmento.
- [ ] Propuesta de valor y mensajes por segmento.
- [ ] Hipótesis de pricing (Free/Pro/Team) con límites iniciales.

### Requisitos no funcionales
- [ ] Alineación entre producto, UX y arquitectura.
- [ ] Trazabilidad de decisiones (ADR o decision log).

## 4) Diseño de solución (alto nivel)
### ICP candidato principal
- Equipos Web3 pequeños (2–10 personas) que comparten entregables por chat y requieren control simple de acceso.

### ICP secundarios
- Freelancers técnicos que entregan assets/código a clientes.
- Comunidades dev/DAO que publican material mixto público/privado.

### JTBD prioritarios
1. Compartir archivos/código en menos de 60 segundos.
2. Restringir acceso a wallet específica sin fricción de cuenta.
3. Mantener evidencia verificable de envío/apertura cuando sea necesario.

### Propuesta de valor
"Link-first sharing con wallet gate nativo y trazabilidad verificable, sin fricción operativa."

### Hipótesis de pricing inicial
- Free: límite de tamaño y retención corta.
- Pro: mayor tamaño, retención extendida, branding básico.
- Team: workspaces, roles, auditoría y cuotas compartidas.

## 5) Criterios de aceptación
- [ ] ICP principal y secundarios aprobados.
- [ ] JTBD priorizados y vinculados a métricas de producto.
- [ ] Posicionamiento y propuesta de valor final aprobados.
- [ ] Backlog priorizado de Specs 1–10 aprobado.

## 6) Riesgos y mitigaciones
- Riesgo: sobre-enfoque en "blockchain feature" vs problema real de sharing.
  - Mitigación: priorizar narrativa de velocidad/control, con on-chain como respaldo opcional.
- Riesgo: pricing sin validación de disposición a pagar.
  - Mitigación: entrevistas + smoke tests de pricing en landing.

## 7) Métricas de éxito
- North Star propuesta: shares abiertos exitosamente / semana.
- Activación: porcentaje de usuarios que crea y comparte su primer link en <10 min.
- Retención: porcentaje de creadores que repite flujo en 7/30 días.

## 8) Plan de entrega
- Fase 1: discovery (entrevistas + benchmark + JTBD).
- Fase 2: definición de posicionamiento y pricing hypothesis.
- Fase 3: validación con landing/experimentos y cierre de roadmap.

## 9) Validación
- Revisión cruzada entre producto, diseño e ingeniería.
- Validación con usuarios objetivo (mínimo 8–12 entrevistas).
- Ajuste de messaging con test de propuesta de valor.

## 10) Artefactos entregables
- ICP matrix.
- JTBD map.
- Value proposition canvas.
- Pricing hypothesis v1.
- Roadmap priorizado con dependencias.

# Sistema Distribuido de Procesamiento de Eventos en Tiempo Real

## Objetivo

Diseñar e implementar un sistema capaz de recibir eventos en alto volumen, procesarlos y exponerlos en tiempo casi real para su visualización y análisis.

---

## Estructura del Monorepo

```
pruebaClay/
├── apps/
│   ├── api/              # NestJS - Backend (puerto 4000)
│   └── front/            # NextJS - Frontend (puerto 3000)
├── packages/
│   └── shared-lib/       # Librería compartida (DTOs, schemas, enums)
├── turbo.json            # Configuración Turborepo
├── package.json          # Yarn workspaces root
├── tsconfig.base.json
├── Dockerfile            # Multi-stage build
└── .github/workflows/    # CI/CD
```

---

## Stack Tecnológico

| Componente | Tecnología |
|------------|------------|
| Monorepo | Turborepo + Yarn |
| Backend | NestJS + TypeScript |
| Frontend | NextJS 14 + React |
| Base de datos | MongoDB |
| Message Broker | Apache Kafka (kafkajs) |
| Real-time | SSE (Server-Sent Events) |
| Testing | Jest + RTL |
| Container | Dockerfile multi-stage |

---

## Arquitectura de Procesamiento

```
┌─────────────┐     ┌──────────────┐     ┌─────────────────┐
│   Cliente   │────▶│  POST /events │────▶│ Kafka Producer  │
└─────────────┘     └──────────────┘     └────────┬────────┘
                                                  │
                                                  ▼
                                         ┌───────────────┐
                                         │ Topic: events │
                                         └───────┬───────┘
                                                 │
                                                 ▼
                                        ┌────────────────┐
                                        │ Kafka Consumer │
                                        └───────┬────────┘
                                                │
                           ┌────────────────────┼────────────────────┐
                           ▼                    ▼                    ▼
                    ┌─────────────┐      ┌─────────────┐      ┌─────────────┐
                    │   MongoDB   │      │ SSE Broadcast│      │   Metrics   │
                    └─────────────┘      └─────────────┘      └─────────────┘
```

---

## Fases de Implementación

### Fase 1: Configuración del Monorepo

1. **Root config**: `package.json` con Yarn workspaces
2. **Turborepo**: `turbo.json` con pipelines de build/test/lint
3. **TypeScript base**: Configuración compartida con path aliases
4. **ESLint/Prettier**: Configuración unificada
5. **Dockerfile**: Multi-stage build parametrizado con `WORKSPACE_APP`

---

### Fase 2: Packages/Shared-Lib (Librería Compartida)

- **DTOs**: `EventDto`, `MetricsDto`, `QueryFiltersDto`
- **Schemas**: Mongoose schemas para eventos
- **Enums**: `EventType`, `EventStatus`
- **Interfaces**: Tipos compartidos entre API y Frontend
- **Utils**: Funciones de validación y formateo

---

### Fase 3: Apps/API (NestJS Backend)

#### Módulos principales:

1. **Events Module**
   - `POST /events` - Ingesta de eventos (produce a Kafka)
   - `GET /events` - Consulta con filtros (tiempo, tipo)
   - `GET /events/stream` - SSE para tiempo real

2. **Metrics Module**
   - `GET /metrics` - Eventos/minuto, tipos, tasas
   - `GET /metrics/health` - Estado del sistema

3. **Kafka Module** (kafkajs)
   - **Producer**: Publica eventos al topic `events`
   - **Consumer**: Consume eventos y persiste en MongoDB
   - **Topics**: `events`, `events-dlq` (dead letter queue)

#### Características:
- **Alto throughput**: Kafka maneja millones de eventos
- **Tolerancia a fallos**: Consumer groups, offset management
- **Dead Letter Queue**: Topic para eventos fallidos
- **MongoDB indexes**: Por `timestamp`, `eventType`, compound indexes
- **Batch processing**: Consumer procesa en lotes

---

### Fase 4: Apps/Front (NextJS Frontend)

1. **Dashboard principal**
   - Feed de eventos en tiempo real (SSE)
   - Gráficos de métricas (eventos/min, distribución por tipo)

2. **Componentes**
   - `EventList`: Lista con auto-scroll
   - `MetricsChart`: Gráficos con Recharts
   - `EventFilters`: Filtros por tipo y rango de tiempo

3. **Estado**: React Query para fetching + cache

---

### Fase 5: Features Adicionales

1. **Tests unitarios**
   - Jest para API y Shared-lib
   - React Testing Library para Front

2. **Dockerfile Multi-stage**
   - Stages: MANIFESTS → DEPS → BUILD → RUNTIME
   - Parametrizado con `WORKSPACE_APP`
   - Stage RUNTIME_TEST para lint y tests

3. **CI/CD (GitHub Actions)**
   - Lint → Test → Build → Deploy
   - Cache de Turborepo

4. **Alertas** (opcional)
   - Webhook a Slack ante errores críticos

5. **Documentación**
   - Swagger/OpenAPI para la API
   - Diagrama de arquitectura

---

## Scripts de Turbo

```bash
yarn dev              # Todos los servicios en paralelo
yarn build            # Build con cache
yarn build:api        # Build solo API
yarn build:front      # Build solo Frontend
yarn test             # Tests en todos los workspaces
yarn lint             # Lint unificado
yarn start:api        # Iniciar API en producción
yarn start:front      # Iniciar Frontend en producción
```

---

## Ejemplo de Evento

```json
{
  "eventType": "click",
  "userId": "abc123",
  "timestamp": 1731234567890,
  "metadata": { "page": "/home" }
}
```

---

## Requisitos del Sistema

- Node.js >= 20.0.0
- Yarn 1.22.x
- MongoDB (conexión externa)
- Apache Kafka (conexión externa)

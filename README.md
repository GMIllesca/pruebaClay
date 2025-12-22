# Events System - Sistema Distribuido de Procesamiento de Eventos

Sistema distribuido para procesamiento de eventos en tiempo casi real con arquitectura de microservicios.

## Stack Tecnológico

| Componente | Tecnología |
|------------|------------|
| Monorepo | Turborepo + Yarn workspaces |
| Backend | NestJS + TypeScript |
| Frontend | NextJS 14 + React + TailwindCSS |
| Base de datos | MongoDB |
| Message Broker | Apache Kafka (KRaft mode) |
| Real-time | Server-Sent Events (SSE) |
| IaC | OpenTofu |

---

## Guía Rápida - Paso a Paso

### Paso 1: Requisitos previos

Asegúrate de tener instalado:

```bash
# Node.js 20+
node --version  # Debe ser >= 20.0.0

# Yarn
yarn --version  # Debe ser >= 1.22.x

# Docker
docker --version

# OpenTofu (para infraestructura)
brew install opentofu

# jq (para el script de pruebas)
brew install jq
```

### Paso 2: Clonar e instalar dependencias

```bash
# Clonar el repositorio
git clone <repo-url>
cd pruebaKafka

# Instalar dependencias
yarn install
```

### Paso 3: Levantar infraestructura (MongoDB + Kafka)

```bash
# Ir al directorio de infraestructura
cd infra

# Inicializar OpenTofu
tofu init

# Crear la infraestructura
tofu apply

# Volver al root
cd ..
```

Esto levanta automáticamente:
- **MongoDB** en `localhost:27017`
- **Kafka** en `localhost:9092`
- **Kafka UI** en `http://localhost:8080`

### Paso 4: Iniciar la aplicación

```bash
# Iniciar API y Frontend en paralelo
yarn dev
```

Espera a ver:
```
Application is running on: http://localhost:4000
Kafka consumer connected
Kafka producer connected
```

### Paso 5: Verificar que todo funciona

Abre en tu navegador:
- **Frontend**: http://localhost:3000
- **API Docs**: http://localhost:4000/api/docs
- **Kafka UI**: http://localhost:8080

### Paso 6: Ejecutar pruebas

```bash
# Prueba básica del sistema
./scripts/test-system.sh

# Prueba de carga (1000 eventos)
./scripts/load-test.sh
```

---

## Scripts de Prueba

### Test básico (`test-system.sh`)

Verifica que el sistema funciona correctamente:

```bash
./scripts/test-system.sh
```

- Verifica conexión a la API
- Crea un evento individual
- Crea un batch de 5 eventos
- Muestra métricas finales

### Prueba de carga (`load-test.sh`)

Simula alto volumen de eventos:

```bash
# Sintaxis
./scripts/load-test.sh [total_events] [batch_size] [concurrent] [delay_ms]

# Ejemplos
./scripts/load-test.sh                    # 1000 eventos (default)
./scripts/load-test.sh 5000               # 5000 eventos
./scripts/load-test.sh 10000 100 10       # 10K eventos, batches de 100, 10 concurrentes
./scripts/load-test.sh 50000 200 20 50    # 50K eventos, prueba extrema
```

| Parámetro | Default | Descripción |
|-----------|---------|-------------|
| `total_events` | 1000 | Total de eventos a enviar |
| `batch_size` | 50 | Eventos por batch |
| `concurrent` | 5 | Requests concurrentes |
| `delay_ms` | 100 | Delay entre grupos de batches |

El script muestra:
- Throughput (eventos/segundo)
- Tiempo total de ejecución
- Tasa de éxito
- Distribución por tipo de evento

---

## Estructura del Proyecto

```
pruebaKafka/
├── apps/
│   ├── api/              # NestJS Backend (puerto 4000)
│   └── front/            # NextJS Frontend (puerto 3000)
├── packages/
│   └── shared-lib/       # DTOs, schemas, enums compartidos
├── infra/                # OpenTofu - infraestructura
├── scripts/              # Scripts de utilidad
├── Dockerfile            # Multi-stage build
└── .github/workflows/    # CI/CD
```

---

## Comandos Útiles

### Desarrollo

```bash
yarn dev              # Iniciar todo
yarn dev --filter=api # Solo API
yarn dev --filter=front # Solo Frontend
```

### Build

```bash
yarn build            # Build completo
yarn build:api        # Solo API
yarn build:front      # Solo Frontend
```

### Testing

```bash
yarn test             # Todos los tests
yarn test:api         # Tests de API
yarn test:front       # Tests de Frontend
```

### Lint

```bash
yarn lint             # Verificar código
yarn lint:fix         # Corregir automáticamente
```

### Infraestructura

```bash
cd infra
tofu apply            # Levantar infraestructura
tofu destroy          # Destruir infraestructura
tofu show             # Ver estado actual
```

### Detener Todo

Para detener completamente el sistema:

```bash
# 1. Detener las aplicaciones (API y Frontend)
# Presiona Ctrl+C en la terminal donde ejecutaste "yarn dev"

# 2. Detener la infraestructura (Kafka + MongoDB)
cd infra
tofu destroy

# Confirma con "yes" cuando se solicite
```

Para verificar que todo está detenido:

```bash
# Verificar que no hay contenedores corriendo
docker ps

# Debería mostrar una lista vacía o sin contenedores de events-*
```

**Nota**: Los datos de MongoDB se pierden al ejecutar `tofu destroy`. Si necesitas persistencia, modifica el volumen en `infra/main.tf`.

---

## API Endpoints

### Events

| Método | Endpoint | Descripción |
|--------|----------|-------------|
| POST | `/events` | Crear un evento |
| POST | `/events/batch` | Crear múltiples eventos |
| GET | `/events` | Listar eventos con filtros |
| GET | `/events/:id` | Obtener evento por ID |
| GET | `/events/stream` | Stream SSE en tiempo real |

### Metrics

| Método | Endpoint | Descripción |
|--------|----------|-------------|
| GET | `/metrics` | Métricas del sistema |
| GET | `/metrics/health` | Estado de salud |
| GET | `/metrics/timeline` | Timeline de eventos |

---

## Ejemplos de Uso

### Crear un evento

```bash
curl -X POST http://localhost:4000/events \
  -H "Content-Type: application/json" \
  -d '{
    "eventType": "click",
    "userId": "user123",
    "timestamp": 1731234567890,
    "metadata": { "page": "/home" }
  }'
```

### Crear eventos en batch

```bash
curl -X POST http://localhost:4000/events/batch \
  -H "Content-Type: application/json" \
  -d '{
    "events": [
      {"eventType": "click", "userId": "user1", "timestamp": 1731234567890},
      {"eventType": "page_view", "userId": "user2", "timestamp": 1731234567891}
    ]
  }'
```

### Consultar eventos

```bash
# Todos los eventos
curl "http://localhost:4000/events?limit=10"

# Filtrar por tipo
curl "http://localhost:4000/events?eventType=click"

# Por rango de tiempo
curl "http://localhost:4000/events?startTime=1731000000000&endTime=1732000000000"
```

### Ver métricas

```bash
curl http://localhost:4000/metrics
```

### Ver estado de salud

```bash
curl http://localhost:4000/metrics/health
```

---

## Tipos de Evento

- `click` - Clicks de usuario
- `page_view` - Vistas de página
- `form_submit` - Envíos de formulario
- `transaction` - Transacciones
- `error` - Errores
- `custom` - Eventos personalizados

---

## Arquitectura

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

## Docker

### Build de imágenes

```bash
# API
docker build \
  --build-arg WORKSPACE_APP=api \
  --build-arg NODE_ENV=production \
  -t events-api .

# Frontend
docker build \
  --build-arg WORKSPACE_APP=front \
  --build-arg NODE_ENV=production \
  -t events-front .
```

---

## Variables de Entorno

### API (`apps/api/.env`)

```env
NODE_ENV=development
PORT=4000

# MongoDB
MONGODB_URI=mongodb://localhost:27017/events-system

# Kafka
KAFKA_BROKERS=localhost:9092
KAFKA_CLIENT_ID=events-api
KAFKA_CONSUMER_GROUP=events-consumer-group

# Alerts (optional)
SLACK_WEBHOOK_URL=https://hooks.slack.com/services/YOUR/WEBHOOK/URL
```

---

## Sistema de Alertas

El sistema incluye alertas automáticas que pueden enviarse a Slack cuando ocurren errores críticos.

### Configurar Slack Webhook

1. Ve a [Slack API](https://api.slack.com/apps)
2. Crea una nueva app o usa una existente
3. Activa "Incoming Webhooks"
4. Copia la URL del webhook
5. Añádela a tu `.env`:

```env
SLACK_WEBHOOK_URL=https://hooks.slack.com/services/T00000000/B00000000/XXXXXXXXXXXXXXXXXXXXXXXX
```

### Eventos que generan alertas

| Evento | Nivel | Descripción |
|--------|-------|-------------|
| Kafka connection failed | Error | Fallo al conectar con Kafka |
| Messages sent to DLQ | Warning | Mensajes enviados a Dead Letter Queue |

### Uso programático

```typescript
import { AlertsService } from './alerts/alerts.service';

// Inyectar en tu servicio
constructor(private alertsService: AlertsService) {}

// Enviar alertas
await this.alertsService.info('Title', 'Message');
await this.alertsService.warning('Title', 'Message', { details: 'value' });
await this.alertsService.error('Title', 'Message');
await this.alertsService.critical('Title', 'Message');
```

### Frontend (`apps/front/.env`)

```env
NEXT_PUBLIC_API_URL=http://localhost:4000
```

---

## Troubleshooting

### La API no conecta a MongoDB

```bash
# Verificar que MongoDB está corriendo
docker ps | grep mongodb

# Ver logs
docker logs events-mongodb
```

### La API no conecta a Kafka

```bash
# Verificar que Kafka está corriendo
docker ps | grep kafka

# Ver logs
docker logs events-kafka
```

### Error de Reflect.getMetadata en Frontend

El frontend debe importar desde `shared-lib/dist/frontend`:
```typescript
import { EventType } from 'shared-lib/dist/frontend';
```

### Reconstruir shared-lib

```bash
yarn workspace shared-lib build
```

---

## CI/CD

El proyecto incluye GitHub Actions para:

- ✅ Lint automático
- ✅ Tests
- ✅ Build
- ✅ Docker build (en push a main)

---

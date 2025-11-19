# Infrastructure - OpenTofu

Configuración de infraestructura local usando OpenTofu y Docker.

## Requisitos

- [OpenTofu](https://opentofu.org/docs/intro/install/) >= 1.6.0
- Docker Desktop o Docker Engine

## Servicios incluidos

| Servicio | Puerto | Descripción |
|----------|--------|-------------|
| Kafka | 9092 | Message broker |
| Zookeeper | 2181 | Kafka coordination |
| Kafka UI | 8080 | UI para monitorear Kafka |
| MongoDB | 27017 | Base de datos |

## Uso

### Inicializar

```bash
cd infra
tofu init
```

### Levantar infraestructura

```bash
tofu apply
```

Esto creará:
- Red Docker para los servicios
- Zookeeper
- Kafka
- Kafka UI (para debugging)
- MongoDB con volumen persistente

### Ver estado

```bash
tofu show
```

### Destruir infraestructura

```bash
tofu destroy
```

## Acceso a servicios

### Kafka

- **Bootstrap servers**: `localhost:9092`
- Los topics se crean automáticamente cuando la API inicia

### MongoDB

- **URI**: `mongodb://localhost:27017/events-system`

### Kafka UI

Abre `http://localhost:8080` para:
- Ver topics
- Inspeccionar mensajes
- Monitorear consumer groups
- Ver métricas del broker

## Configuración en .env

Una vez levantada la infraestructura, tu `.env` debería tener:

```env
# MongoDB
MONGODB_URI=mongodb://localhost:27017/events-system

# Kafka
KAFKA_BROKERS=localhost:9092
KAFKA_CLIENT_ID=events-api
KAFKA_CONSUMER_GROUP=events-consumer-group
```

## Troubleshooting

### Kafka no inicia

Asegúrate que Zookeeper esté corriendo:
```bash
docker logs events-zookeeper
```

### Verificar conectividad de Kafka

```bash
docker exec -it events-kafka kafka-topics --list --bootstrap-server localhost:9092
```

### Ver logs de Kafka

```bash
docker logs -f events-kafka
```

### Crear topic manualmente

```bash
docker exec -it events-kafka kafka-topics --create \
  --topic events \
  --bootstrap-server localhost:9092 \
  --partitions 3 \
  --replication-factor 1
```

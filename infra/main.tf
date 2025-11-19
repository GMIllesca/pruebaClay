# OpenTofu configuration for local development infrastructure
# Uses Docker provider to run Kafka (KRaft mode) and MongoDB locally

terraform {
  required_version = ">= 1.6.0"

  required_providers {
    docker = {
      source  = "kreuzwerker/docker"
      version = "~> 3.0"
    }
  }
}

provider "docker" {
  host = "unix:///var/run/docker.sock"
}

# Network for services
resource "docker_network" "events_network" {
  name = "events-system-network"
}

# Kafka with KRaft (no Zookeeper needed)
resource "docker_image" "kafka" {
  name = "apache/kafka:3.7.0"
}

resource "docker_container" "kafka" {
  name  = "events-kafka"
  image = docker_image.kafka.image_id

  ports {
    internal = 9092
    external = 9092
  }

  env = [
    # KRaft mode settings
    "KAFKA_NODE_ID=1",
    "KAFKA_PROCESS_ROLES=broker,controller",
    "KAFKA_LISTENERS=PLAINTEXT://0.0.0.0:9092,CONTROLLER://0.0.0.0:9093",
    "KAFKA_ADVERTISED_LISTENERS=PLAINTEXT://localhost:9092",
    "KAFKA_CONTROLLER_LISTENER_NAMES=CONTROLLER",
    "KAFKA_LISTENER_SECURITY_PROTOCOL_MAP=CONTROLLER:PLAINTEXT,PLAINTEXT:PLAINTEXT",
    "KAFKA_CONTROLLER_QUORUM_VOTERS=1@localhost:9093",
    "KAFKA_OFFSETS_TOPIC_REPLICATION_FACTOR=1",
    "KAFKA_TRANSACTION_STATE_LOG_REPLICATION_FACTOR=1",
    "KAFKA_TRANSACTION_STATE_LOG_MIN_ISR=1",
    "KAFKA_AUTO_CREATE_TOPICS_ENABLE=true",
    "CLUSTER_ID=MkU3OEVBNTcwNTJENDM2Qk"
  ]

  networks_advanced {
    name = docker_network.events_network.name
  }

  restart = "unless-stopped"
}

# Kafka UI (optional - for debugging)
resource "docker_image" "kafka_ui" {
  name = "provectuslabs/kafka-ui:latest"
}

resource "docker_container" "kafka_ui" {
  name  = "events-kafka-ui"
  image = docker_image.kafka_ui.image_id

  ports {
    internal = 8080
    external = 8080
  }

  env = [
    "KAFKA_CLUSTERS_0_NAME=local",
    "KAFKA_CLUSTERS_0_BOOTSTRAPSERVERS=host.docker.internal:9092"
  ]

  networks_advanced {
    name = docker_network.events_network.name
  }

  depends_on = [docker_container.kafka]
  restart    = "unless-stopped"
}

# MongoDB
resource "docker_image" "mongodb" {
  name = "mongo:7.0"
}

resource "docker_container" "mongodb" {
  name  = "events-mongodb"
  image = docker_image.mongodb.image_id

  ports {
    internal = 27017
    external = 27017
  }

  env = [
    "MONGO_INITDB_DATABASE=events-system"
  ]

  volumes {
    volume_name    = docker_volume.mongodb_data.name
    container_path = "/data/db"
  }

  networks_advanced {
    name = docker_network.events_network.name
  }

  restart = "unless-stopped"
}

# MongoDB data volume
resource "docker_volume" "mongodb_data" {
  name = "events-mongodb-data"
}

# Outputs
output "kafka_bootstrap_servers" {
  value       = "localhost:9092"
  description = "Kafka bootstrap servers for local development"
}

output "mongodb_uri" {
  value       = "mongodb://localhost:27017/events-system"
  description = "MongoDB connection URI"
}

output "kafka_ui_url" {
  value       = "http://localhost:8080"
  description = "Kafka UI for monitoring"
}

variable "environment" {
  description = "Environment name"
  type        = string
  default     = "development"
}

variable "kafka_partitions" {
  description = "Number of partitions for Kafka topics"
  type        = number
  default     = 3
}

variable "mongodb_database" {
  description = "MongoDB database name"
  type        = string
  default     = "events-system"
}

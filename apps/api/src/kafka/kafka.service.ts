import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Kafka, Admin } from 'kafkajs';

@Injectable()
export class KafkaService implements OnModuleInit, OnModuleDestroy {
  private kafka: Kafka;
  private admin: Admin;
  private isConnected = false;

  constructor(private configService: ConfigService) {
    const brokers = this.configService.get<string>('KAFKA_BROKERS')?.split(',') || [
      'localhost:9092',
    ];
    const clientId = this.configService.get<string>('KAFKA_CLIENT_ID') || 'events-api';

    this.kafka = new Kafka({
      clientId,
      brokers,
      retry: {
        initialRetryTime: 100,
        retries: 8,
      },
    });

    this.admin = this.kafka.admin();
  }

  async onModuleInit() {
    try {
      await this.admin.connect();
      this.isConnected = true;
      console.log('Kafka admin connected');

      // Create topics if they don't exist
      await this.createTopics();
    } catch (error) {
      console.error('Failed to connect Kafka admin:', error);
      this.isConnected = false;
    }
  }

  async onModuleDestroy() {
    await this.admin.disconnect();
    this.isConnected = false;
  }

  getKafka(): Kafka {
    return this.kafka;
  }

  isKafkaConnected(): boolean {
    return this.isConnected;
  }

  private async createTopics() {
    const topics = [
      { topic: 'events', numPartitions: 3, replicationFactor: 1 },
      { topic: 'events-dlq', numPartitions: 1, replicationFactor: 1 },
    ];

    try {
      const existingTopics = await this.admin.listTopics();
      const topicsToCreate = topics.filter((t) => !existingTopics.includes(t.topic));

      if (topicsToCreate.length > 0) {
        await this.admin.createTopics({
          topics: topicsToCreate,
        });
        console.log(
          'Created topics:',
          topicsToCreate.map((t) => t.topic),
        );
      }
    } catch (error) {
      console.error('Failed to create topics:', error);
    }
  }
}

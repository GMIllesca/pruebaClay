import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { Producer, Message } from 'kafkajs';
import { KafkaService } from './kafka.service';

@Injectable()
export class KafkaProducerService implements OnModuleInit, OnModuleDestroy {
  private producer: Producer;
  private isConnected = false;

  constructor(private kafkaService: KafkaService) {
    this.producer = this.kafkaService.getKafka().producer({
      allowAutoTopicCreation: true,
      transactionTimeout: 30000,
    });
  }

  async onModuleInit() {
    try {
      await this.producer.connect();
      this.isConnected = true;
      console.log('Kafka producer connected');
    } catch (error) {
      console.error('Failed to connect Kafka producer:', error);
      this.isConnected = false;
    }
  }

  async onModuleDestroy() {
    await this.producer.disconnect();
    this.isConnected = false;
  }

  async send(topic: string, messages: Message[]): Promise<void> {
    if (!this.isConnected) {
      throw new Error('Kafka producer is not connected');
    }

    await this.producer.send({
      topic,
      messages,
    });
  }

  async sendEvent(event: unknown): Promise<void> {
    const message: Message = {
      key: String(Date.now()),
      value: JSON.stringify(event),
      timestamp: String(Date.now()),
    };

    await this.send('events', [message]);
  }

  async sendBatch(events: unknown[]): Promise<void> {
    const messages: Message[] = events.map((event, index) => ({
      key: `${Date.now()}-${index}`,
      value: JSON.stringify(event),
      timestamp: String(Date.now()),
    }));

    await this.send('events', messages);
  }

  isProducerConnected(): boolean {
    return this.isConnected;
  }
}

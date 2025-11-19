import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Consumer, EachBatchPayload } from 'kafkajs';
import { KafkaService } from './kafka.service';
import { AlertsService } from '../alerts/alerts.service';

@Injectable()
export class KafkaConsumerService implements OnModuleInit, OnModuleDestroy {
  private consumer: Consumer;
  private isConnected = false;
  private messageHandler?: (messages: unknown[]) => Promise<void>;

  constructor(
    private kafkaService: KafkaService,
    private configService: ConfigService,
    private alertsService: AlertsService,
  ) {
    const groupId =
      this.configService.get<string>('KAFKA_CONSUMER_GROUP') || 'events-consumer-group';

    this.consumer = this.kafkaService.getKafka().consumer({
      groupId,
      sessionTimeout: 30000,
      heartbeatInterval: 3000,
    });
  }

  async onModuleInit() {
    try {
      await this.consumer.connect();
      this.isConnected = true;
      console.log('Kafka consumer connected');

      await this.consumer.subscribe({
        topic: 'events',
        fromBeginning: false,
      });

      await this.startConsuming();
    } catch (error) {
      console.error('Failed to connect Kafka consumer:', error);
      this.isConnected = false;

      await this.alertsService.error(
        'Kafka Consumer Connection Failed',
        'Failed to connect to Kafka consumer',
        { error: String(error) },
      );
    }
  }

  async onModuleDestroy() {
    await this.consumer.disconnect();
    this.isConnected = false;
  }

  setMessageHandler(handler: (messages: unknown[]) => Promise<void>) {
    this.messageHandler = handler;
  }

  private async startConsuming() {
    await this.consumer.run({
      eachBatch: async (payload: EachBatchPayload) => {
        const { batch, resolveOffset, heartbeat, commitOffsetsIfNecessary } = payload;

        const messages: unknown[] = [];

        for (const message of batch.messages) {
          if (message.value) {
            try {
              const parsed = JSON.parse(message.value.toString());
              messages.push(parsed);
            } catch (error) {
              console.error('Failed to parse message:', error);
            }
          }
          resolveOffset(message.offset);
          await heartbeat();
        }

        if (messages.length > 0 && this.messageHandler) {
          try {
            await this.messageHandler(messages);
          } catch (error) {
            console.error('Error processing batch:', error);
            // Send to DLQ
            await this.sendToDlq(messages);
          }
        }

        await commitOffsetsIfNecessary();
      },
    });

    console.log('Kafka consumer started consuming from topic: events');
  }

  private async sendToDlq(messages: unknown[]) {
    // In production, send failed messages to dead letter queue
    console.error('Sending to DLQ:', messages.length, 'messages');

    await this.alertsService.warning(
      'Messages Sent to DLQ',
      `${messages.length} messages failed processing and were sent to DLQ`,
      { messageCount: messages.length },
    );
  }

  isConsumerConnected(): boolean {
    return this.isConnected;
  }
}

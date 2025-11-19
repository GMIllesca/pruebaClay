import { Injectable, OnModuleInit } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Subject } from 'rxjs';
import { Event, EventDocument } from './schemas/event.schema';
import { KafkaProducerService, KafkaConsumerService } from '../kafka';
import { CreateEventDto, QueryFiltersDto, EventStatus } from 'shared-lib';

@Injectable()
export class EventsService implements OnModuleInit {
  private eventStream = new Subject<EventDocument>();

  constructor(
    @InjectModel(Event.name) private eventModel: Model<EventDocument>,
    private kafkaProducer: KafkaProducerService,
    private kafkaConsumer: KafkaConsumerService,
  ) {}

  onModuleInit() {
    // Set up consumer to process events
    this.kafkaConsumer.setMessageHandler(this.processEvents.bind(this));
  }

  async create(createEventDto: CreateEventDto): Promise<{ success: boolean; message: string }> {
    // Send to Kafka for async processing
    await this.kafkaProducer.sendEvent(createEventDto);
    return { success: true, message: 'Event queued for processing' };
  }

  async createBatch(events: CreateEventDto[]): Promise<{ success: boolean; count: number }> {
    await this.kafkaProducer.sendBatch(events);
    return { success: true, count: events.length };
  }

  async findAll(filters: QueryFiltersDto): Promise<EventDocument[]> {
    const query: Record<string, unknown> = {};

    if (filters.eventType) {
      query.eventType = filters.eventType;
    }

    if (filters.userId) {
      query.userId = filters.userId;
    }

    if (filters.startTime || filters.endTime) {
      query.timestamp = {};
      if (filters.startTime) {
        (query.timestamp as Record<string, unknown>).$gte = filters.startTime;
      }
      if (filters.endTime) {
        (query.timestamp as Record<string, unknown>).$lte = filters.endTime;
      }
    }

    return this.eventModel
      .find(query)
      .sort({ timestamp: -1 })
      .skip(filters.offset || 0)
      .limit(filters.limit || 100)
      .exec();
  }

  async findOne(id: string): Promise<EventDocument | null> {
    return this.eventModel.findById(id).exec();
  }

  getEventStream() {
    return this.eventStream.asObservable();
  }

  private async processEvents(messages: unknown[]): Promise<void> {
    const events = messages as CreateEventDto[];
    const processedAt = new Date();

    // Batch insert for performance
    const documents = events.map((event) => ({
      ...event,
      status: EventStatus.PROCESSED,
      processedAt,
    }));

    const inserted = await this.eventModel.insertMany(documents);

    // Emit events to SSE stream
    for (const doc of inserted) {
      this.eventStream.next(doc as EventDocument);
    }

    console.log(`Processed ${inserted.length} events`);
  }

  async getCount(filters?: QueryFiltersDto): Promise<number> {
    const query: Record<string, unknown> = {};

    if (filters?.eventType) {
      query.eventType = filters.eventType;
    }

    if (filters?.startTime || filters?.endTime) {
      query.timestamp = {};
      if (filters.startTime) {
        (query.timestamp as Record<string, unknown>).$gte = filters.startTime;
      }
      if (filters.endTime) {
        (query.timestamp as Record<string, unknown>).$lte = filters.endTime;
      }
    }

    return this.eventModel.countDocuments(query).exec();
  }

  async getLastEvent(): Promise<EventDocument | null> {
    return this.eventModel.findOne().sort({ createdAt: -1 }).exec();
  }
}

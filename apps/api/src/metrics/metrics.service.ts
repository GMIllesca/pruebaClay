import { Injectable } from '@nestjs/common';
import { InjectModel, InjectConnection } from '@nestjs/mongoose';
import { Model, Connection } from 'mongoose';
import { Event, EventDocument } from '../events/schemas/event.schema';
import { KafkaService, KafkaProducerService, KafkaConsumerService } from '../kafka';
import { MetricsResponseDto, HealthResponseDto, getMinutesAgo } from 'shared-lib';

@Injectable()
export class MetricsService {
  private startTime = Date.now();

  constructor(
    @InjectModel(Event.name) private eventModel: Model<EventDocument>,
    @InjectConnection() private connection: Connection,
    private kafkaService: KafkaService,
    private kafkaProducer: KafkaProducerService,
    private kafkaConsumer: KafkaConsumerService,
  ) {}

  async getMetrics(): Promise<MetricsResponseDto> {
    const fiveMinutesAgo = getMinutesAgo(5);

    // Total events
    const totalEvents = await this.eventModel.countDocuments().exec();

    // Events per minute (last 5 minutes average)
    const recentEvents = await this.eventModel
      .countDocuments({
        timestamp: { $gte: fiveMinutesAgo },
      })
      .exec();
    const eventsPerMinute = Math.round(recentEvents / 5);

    // Events by type
    const eventsByType = await this.eventModel
      .aggregate([
        {
          $group: {
            _id: '$eventType',
            count: { $sum: 1 },
          },
        },
      ])
      .exec();

    const eventsByTypeMap: Record<string, number> = {};
    for (const item of eventsByType) {
      eventsByTypeMap[item._id] = item.count;
    }

    // Average processing time (difference between processedAt and timestamp)
    const processingTimeAgg = await this.eventModel
      .aggregate([
        {
          $match: {
            processedAt: { $exists: true },
            timestamp: { $gte: fiveMinutesAgo },
          },
        },
        {
          $project: {
            processingTime: {
              $subtract: ['$processedAt', { $toDate: '$timestamp' }],
            },
          },
        },
        {
          $group: {
            _id: null,
            avgTime: { $avg: '$processingTime' },
          },
        },
      ])
      .exec();

    const averageProcessingTime = processingTimeAgg[0]?.avgTime || 0;

    return {
      totalEvents,
      eventsPerMinute,
      eventsByType: eventsByTypeMap,
      averageProcessingTime: Math.round(averageProcessingTime),
      timestamp: new Date(),
    };
  }

  async getHealth(): Promise<HealthResponseDto> {
    const mongoConnected = this.connection.readyState === 1;
    const kafkaConnected =
      this.kafkaService.isKafkaConnected() &&
      this.kafkaProducer.isProducerConnected() &&
      this.kafkaConsumer.isConsumerConnected();

    let status: 'healthy' | 'degraded' | 'unhealthy' = 'healthy';

    if (!mongoConnected || !kafkaConnected) {
      status = 'unhealthy';
    } else if (!kafkaConnected) {
      status = 'degraded';
    }

    // Get last event
    const lastEvent = await this.eventModel.findOne().sort({ createdAt: -1 }).exec();

    return {
      status,
      kafka: kafkaConnected,
      mongodb: mongoConnected,
      uptime: Math.round((Date.now() - this.startTime) / 1000),
      lastEventAt: lastEvent?.createdAt,
    };
  }

  async getEventsByTimeRange(
    startTime: number,
    endTime: number,
    interval: number = 60000, // 1 minute default
  ): Promise<{ time: number; count: number }[]> {
    const events = await this.eventModel
      .aggregate([
        {
          $match: {
            timestamp: { $gte: startTime, $lte: endTime },
          },
        },
        {
          $group: {
            _id: {
              $subtract: ['$timestamp', { $mod: ['$timestamp', interval] }],
            },
            count: { $sum: 1 },
          },
        },
        {
          $sort: { _id: 1 },
        },
      ])
      .exec();

    return events.map((item) => ({
      time: item._id,
      count: item.count,
    }));
  }
}

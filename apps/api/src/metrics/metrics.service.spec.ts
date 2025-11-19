import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken, getConnectionToken } from '@nestjs/mongoose';
import { MetricsService } from './metrics.service';
import { Event } from '../events/schemas/event.schema';
import { KafkaService, KafkaProducerService, KafkaConsumerService } from '../kafka';

describe('MetricsService', () => {
  let service: MetricsService;
  let mockEventModel: any;
  let mockConnection: any;
  let mockKafkaService: any;
  let mockKafkaProducer: any;
  let mockKafkaConsumer: any;

  beforeEach(async () => {
    mockEventModel = {
      countDocuments: jest.fn().mockReturnThis(),
      aggregate: jest.fn().mockReturnThis(),
      findOne: jest.fn().mockReturnThis(),
      sort: jest.fn().mockReturnThis(),
      exec: jest.fn(),
    };

    mockConnection = {
      readyState: 1,
    };

    mockKafkaService = {
      isKafkaConnected: jest.fn().mockReturnValue(true),
    };

    mockKafkaProducer = {
      isProducerConnected: jest.fn().mockReturnValue(true),
    };

    mockKafkaConsumer = {
      isConsumerConnected: jest.fn().mockReturnValue(true),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MetricsService,
        {
          provide: getModelToken(Event.name),
          useValue: mockEventModel,
        },
        {
          provide: getConnectionToken(),
          useValue: mockConnection,
        },
        {
          provide: KafkaService,
          useValue: mockKafkaService,
        },
        {
          provide: KafkaProducerService,
          useValue: mockKafkaProducer,
        },
        {
          provide: KafkaConsumerService,
          useValue: mockKafkaConsumer,
        },
      ],
    }).compile();

    service = module.get<MetricsService>(MetricsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('getMetrics', () => {
    it('should return metrics snapshot', async () => {
      mockEventModel.exec
        .mockResolvedValueOnce(1000) // totalEvents
        .mockResolvedValueOnce(50) // recentEvents
        .mockResolvedValueOnce([
          { _id: 'click', count: 500 },
          { _id: 'page_view', count: 300 },
        ]) // eventsByType
        .mockResolvedValueOnce([{ avgTime: 150 }]); // processingTime

      const result = await service.getMetrics();

      expect(result).toHaveProperty('totalEvents', 1000);
      expect(result).toHaveProperty('eventsPerMinute', 10);
      expect(result).toHaveProperty('eventsByType');
      expect(result).toHaveProperty('averageProcessingTime', 150);
      expect(result).toHaveProperty('timestamp');
    });
  });

  describe('getHealth', () => {
    it('should return healthy status when all services are connected', async () => {
      mockEventModel.exec.mockResolvedValue({ createdAt: new Date() });

      const result = await service.getHealth();

      expect(result.status).toBe('healthy');
      expect(result.kafka).toBe(true);
      expect(result.mongodb).toBe(true);
      expect(result.uptime).toBeGreaterThanOrEqual(0);
    });

    it('should return unhealthy status when MongoDB is disconnected', async () => {
      mockConnection.readyState = 0;
      mockEventModel.exec.mockResolvedValue(null);

      const result = await service.getHealth();

      expect(result.status).toBe('unhealthy');
      expect(result.mongodb).toBe(false);
    });

    it('should return unhealthy status when Kafka is disconnected', async () => {
      mockKafkaService.isKafkaConnected.mockReturnValue(false);
      mockEventModel.exec.mockResolvedValue(null);

      const result = await service.getHealth();

      expect(result.status).toBe('unhealthy');
      expect(result.kafka).toBe(false);
    });
  });

  describe('getEventsByTimeRange', () => {
    it('should return timeline data', async () => {
      const timelineData = [
        { _id: 1000, count: 10 },
        { _id: 2000, count: 15 },
      ];
      mockEventModel.exec.mockResolvedValue(timelineData);

      const result = await service.getEventsByTimeRange(0, 3000);

      expect(mockEventModel.aggregate).toHaveBeenCalled();
      expect(result).toEqual([
        { time: 1000, count: 10 },
        { time: 2000, count: 15 },
      ]);
    });
  });
});

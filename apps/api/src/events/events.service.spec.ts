import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { EventsService } from './events.service';
import { Event } from './schemas/event.schema';
import { KafkaProducerService, KafkaConsumerService } from '../kafka';
import { EventType } from 'shared-lib';

describe('EventsService', () => {
  let service: EventsService;
  let mockEventModel: any;
  let mockKafkaProducer: any;
  let mockKafkaConsumer: any;

  beforeEach(async () => {
    mockEventModel = {
      find: jest.fn().mockReturnThis(),
      findById: jest.fn().mockReturnThis(),
      findOne: jest.fn().mockReturnThis(),
      countDocuments: jest.fn().mockReturnThis(),
      insertMany: jest.fn(),
      sort: jest.fn().mockReturnThis(),
      skip: jest.fn().mockReturnThis(),
      limit: jest.fn().mockReturnThis(),
      exec: jest.fn(),
    };

    mockKafkaProducer = {
      sendEvent: jest.fn().mockResolvedValue(undefined),
      sendBatch: jest.fn().mockResolvedValue(undefined),
    };

    mockKafkaConsumer = {
      setMessageHandler: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        EventsService,
        {
          provide: getModelToken(Event.name),
          useValue: mockEventModel,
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

    service = module.get<EventsService>(EventsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('should send event to Kafka', async () => {
      const createEventDto = {
        eventType: EventType.CLICK,
        userId: 'user123',
        timestamp: Date.now(),
        metadata: { page: '/home' },
      };

      const result = await service.create(createEventDto);

      expect(mockKafkaProducer.sendEvent).toHaveBeenCalledWith(createEventDto);
      expect(result).toEqual({ success: true, message: 'Event queued for processing' });
    });
  });

  describe('createBatch', () => {
    it('should send multiple events to Kafka', async () => {
      const events = [
        { eventType: EventType.CLICK, userId: 'user1', timestamp: Date.now() },
        { eventType: EventType.PAGE_VIEW, userId: 'user2', timestamp: Date.now() },
      ];

      const result = await service.createBatch(events);

      expect(mockKafkaProducer.sendBatch).toHaveBeenCalledWith(events);
      expect(result).toEqual({ success: true, count: 2 });
    });
  });

  describe('findAll', () => {
    it('should return events with filters', async () => {
      const mockEvents = [
        { _id: '1', eventType: 'click', userId: 'user1' },
        { _id: '2', eventType: 'click', userId: 'user2' },
      ];
      mockEventModel.exec.mockResolvedValue(mockEvents);

      const result = await service.findAll({
        eventType: EventType.CLICK,
        limit: 10,
        offset: 0,
      });

      expect(mockEventModel.find).toHaveBeenCalled();
      expect(result).toEqual(mockEvents);
    });

    it('should filter by time range', async () => {
      mockEventModel.exec.mockResolvedValue([]);

      await service.findAll({
        startTime: 1000,
        endTime: 2000,
      });

      expect(mockEventModel.find).toHaveBeenCalled();
    });
  });

  describe('findOne', () => {
    it('should return event by id', async () => {
      const mockEvent = { _id: '123', eventType: 'click' };
      mockEventModel.exec.mockResolvedValue(mockEvent);

      const result = await service.findOne('123');

      expect(mockEventModel.findById).toHaveBeenCalledWith('123');
      expect(result).toEqual(mockEvent);
    });
  });

  describe('getCount', () => {
    it('should return event count', async () => {
      mockEventModel.exec.mockResolvedValue(100);

      const result = await service.getCount();

      expect(mockEventModel.countDocuments).toHaveBeenCalled();
      expect(result).toBe(100);
    });
  });
});

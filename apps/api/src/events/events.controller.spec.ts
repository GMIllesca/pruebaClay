import { Test, TestingModule } from '@nestjs/testing';
import { EventsController } from './events.controller';
import { EventsService } from './events.service';
import { EventType } from 'shared-lib';

describe('EventsController', () => {
  let controller: EventsController;
  let mockEventsService: any;

  beforeEach(async () => {
    mockEventsService = {
      create: jest.fn(),
      createBatch: jest.fn(),
      findAll: jest.fn(),
      findOne: jest.fn(),
      getEventStream: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [EventsController],
      providers: [
        {
          provide: EventsService,
          useValue: mockEventsService,
        },
      ],
    }).compile();

    controller = module.get<EventsController>(EventsController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('create', () => {
    it('should create an event', async () => {
      const createEventDto = {
        eventType: EventType.CLICK,
        userId: 'user123',
        timestamp: Date.now(),
      };
      mockEventsService.create.mockResolvedValue({ success: true, message: 'Event queued' });

      const result = await controller.create(createEventDto);

      expect(mockEventsService.create).toHaveBeenCalledWith(createEventDto);
      expect(result).toEqual({ success: true, message: 'Event queued' });
    });
  });

  describe('createBatch', () => {
    it('should create batch events', async () => {
      const batchDto = {
        events: [
          { eventType: EventType.CLICK, userId: 'user1', timestamp: Date.now() },
        ],
      };
      mockEventsService.createBatch.mockResolvedValue({ success: true, count: 1 });

      const result = await controller.createBatch(batchDto);

      expect(mockEventsService.createBatch).toHaveBeenCalledWith(batchDto.events);
      expect(result).toEqual({ success: true, count: 1 });
    });
  });

  describe('findAll', () => {
    it('should return events with filters', async () => {
      const mockEvents = [{ _id: '1', eventType: 'click' }];
      mockEventsService.findAll.mockResolvedValue(mockEvents);

      const result = await controller.findAll({ eventType: EventType.CLICK });

      expect(mockEventsService.findAll).toHaveBeenCalled();
      expect(result).toEqual(mockEvents);
    });
  });

  describe('findOne', () => {
    it('should return event by id', async () => {
      const mockEvent = { _id: '123', eventType: 'click' };
      mockEventsService.findOne.mockResolvedValue(mockEvent);

      const result = await controller.findOne('123');

      expect(mockEventsService.findOne).toHaveBeenCalledWith('123');
      expect(result).toEqual(mockEvent);
    });
  });
});

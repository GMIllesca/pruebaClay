import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { KafkaService } from './kafka.service';

describe('KafkaService', () => {
  let service: KafkaService;
  let mockConfigService: any;

  beforeEach(async () => {
    mockConfigService = {
      get: jest.fn((key: string) => {
        const config: Record<string, string> = {
          KAFKA_BROKERS: 'localhost:9092',
          KAFKA_CLIENT_ID: 'test-client',
        };
        return config[key];
      }),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        KafkaService,
        {
          provide: ConfigService,
          useValue: mockConfigService,
        },
      ],
    }).compile();

    service = module.get<KafkaService>(KafkaService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should return kafka instance', () => {
    const kafka = service.getKafka();
    expect(kafka).toBeDefined();
  });

  it('should return connection status', () => {
    // Initially not connected
    expect(service.isKafkaConnected()).toBe(false);
  });

  it('should use config values for brokers', () => {
    expect(mockConfigService.get).toHaveBeenCalledWith('KAFKA_BROKERS');
    expect(mockConfigService.get).toHaveBeenCalledWith('KAFKA_CLIENT_ID');
  });
});

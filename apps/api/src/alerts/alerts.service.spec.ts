import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { AlertsService } from './alerts.service';

describe('AlertsService', () => {
  let service: AlertsService;
  let mockConfigService: any;

  beforeEach(async () => {
    mockConfigService = {
      get: jest.fn().mockReturnValue(undefined),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AlertsService,
        {
          provide: ConfigService,
          useValue: mockConfigService,
        },
      ],
    }).compile();

    service = module.get<AlertsService>(AlertsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('sendAlert', () => {
    it('should send info alert', async () => {
      const logSpy = jest.spyOn(service['logger'], 'log');

      await service.info('Test Title', 'Test message');

      expect(logSpy).toHaveBeenCalled();
    });

    it('should send warning alert', async () => {
      const warnSpy = jest.spyOn(service['logger'], 'warn');

      await service.warning('Test Warning', 'Warning message');

      expect(warnSpy).toHaveBeenCalled();
    });

    it('should send error alert', async () => {
      const errorSpy = jest.spyOn(service['logger'], 'error');

      await service.error('Test Error', 'Error message');

      expect(errorSpy).toHaveBeenCalled();
    });

    it('should send critical alert', async () => {
      const errorSpy = jest.spyOn(service['logger'], 'error');

      await service.critical('Test Critical', 'Critical message');

      expect(errorSpy).toHaveBeenCalled();
    });

    it('should include details in alert', async () => {
      const logSpy = jest.spyOn(service['logger'], 'log');

      await service.info('Test', 'Message', { key: 'value' });

      expect(logSpy).toHaveBeenCalled();
    });
  });

  describe('with webhook configured', () => {
    beforeEach(async () => {
      mockConfigService.get.mockReturnValue('https://hooks.slack.com/test');

      const module: TestingModule = await Test.createTestingModule({
        providers: [
          AlertsService,
          {
            provide: ConfigService,
            useValue: mockConfigService,
          },
        ],
      }).compile();

      service = module.get<AlertsService>(AlertsService);
    });

    it('should be enabled when webhook is configured', () => {
      expect(service['enabled']).toBe(true);
    });

    it('should attempt to send to Slack', async () => {
      const fetchSpy = jest.spyOn(global, 'fetch').mockResolvedValue({
        ok: true,
      } as Response);

      await service.error('Test', 'Message');

      expect(fetchSpy).toHaveBeenCalled();
      fetchSpy.mockRestore();
    });
  });

  describe('without webhook configured', () => {
    it('should be disabled when webhook is not set', () => {
      expect(service['enabled']).toBe(false);
    });

    it('should not attempt to send to Slack', async () => {
      const fetchSpy = jest.spyOn(global, 'fetch');

      await service.error('Test', 'Message');

      expect(fetchSpy).not.toHaveBeenCalled();
    });
  });
});

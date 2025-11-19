import { api } from './api';

// Mock fetch
global.fetch = jest.fn();

describe('api', () => {
  beforeEach(() => {
    (fetch as jest.Mock).mockClear();
  });

  describe('getEvents', () => {
    it('should fetch events without filters', async () => {
      const mockEvents = [{ _id: '1', eventType: 'click' }];
      (fetch as jest.Mock).mockResolvedValue({
        ok: true,
        json: () => Promise.resolve(mockEvents),
      });

      const result = await api.getEvents();

      expect(fetch).toHaveBeenCalledWith('http://localhost:4000/events?');
      expect(result).toEqual(mockEvents);
    });

    it('should fetch events with filters', async () => {
      const mockEvents = [{ _id: '1', eventType: 'click' }];
      (fetch as jest.Mock).mockResolvedValue({
        ok: true,
        json: () => Promise.resolve(mockEvents),
      });

      await api.getEvents({ eventType: 'click', limit: 10 });

      expect(fetch).toHaveBeenCalledWith(
        expect.stringContaining('eventType=click')
      );
      expect(fetch).toHaveBeenCalledWith(
        expect.stringContaining('limit=10')
      );
    });

    it('should throw error on failed request', async () => {
      (fetch as jest.Mock).mockResolvedValue({
        ok: false,
      });

      await expect(api.getEvents()).rejects.toThrow('Failed to fetch events');
    });
  });

  describe('getMetrics', () => {
    it('should fetch metrics', async () => {
      const mockMetrics = { totalEvents: 100, eventsPerMinute: 10 };
      (fetch as jest.Mock).mockResolvedValue({
        ok: true,
        json: () => Promise.resolve(mockMetrics),
      });

      const result = await api.getMetrics();

      expect(fetch).toHaveBeenCalledWith('http://localhost:4000/metrics');
      expect(result).toEqual(mockMetrics);
    });
  });

  describe('getHealth', () => {
    it('should fetch health status', async () => {
      const mockHealth = { status: 'healthy', kafka: true, mongodb: true };
      (fetch as jest.Mock).mockResolvedValue({
        ok: true,
        json: () => Promise.resolve(mockHealth),
      });

      const result = await api.getHealth();

      expect(fetch).toHaveBeenCalledWith('http://localhost:4000/metrics/health');
      expect(result).toEqual(mockHealth);
    });
  });

  describe('createEventStream', () => {
    it('should create EventSource', () => {
      const mockEventSource = jest.fn();
      global.EventSource = mockEventSource as any;

      api.createEventStream();

      expect(mockEventSource).toHaveBeenCalledWith(
        'http://localhost:4000/events/stream'
      );
    });
  });
});

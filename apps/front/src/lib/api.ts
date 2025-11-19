const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

export interface Event {
  _id: string;
  eventType: string;
  userId: string;
  timestamp: number;
  metadata?: Record<string, unknown>;
  status: string;
  processedAt?: string;
  createdAt: string;
}

export interface Metrics {
  totalEvents: number;
  eventsPerMinute: number;
  eventsByType: Record<string, number>;
  averageProcessingTime: number;
  timestamp: string;
}

export interface Health {
  status: 'healthy' | 'degraded' | 'unhealthy';
  kafka: boolean;
  mongodb: boolean;
  uptime: number;
  lastEventAt?: string;
}

export interface EventFilters {
  eventType?: string;
  userId?: string;
  startTime?: number;
  endTime?: number;
  limit?: number;
  offset?: number;
}

export const api = {
  async getEvents(filters?: EventFilters): Promise<Event[]> {
    const params = new URLSearchParams();
    if (filters?.eventType) params.set('eventType', filters.eventType);
    if (filters?.userId) params.set('userId', filters.userId);
    if (filters?.startTime) params.set('startTime', String(filters.startTime));
    if (filters?.endTime) params.set('endTime', String(filters.endTime));
    if (filters?.limit) params.set('limit', String(filters.limit));
    if (filters?.offset) params.set('offset', String(filters.offset));

    const response = await fetch(`${API_URL}/events?${params}`);
    if (!response.ok) throw new Error('Failed to fetch events');
    return response.json();
  },

  async getMetrics(): Promise<Metrics> {
    const response = await fetch(`${API_URL}/metrics`);
    if (!response.ok) throw new Error('Failed to fetch metrics');
    return response.json();
  },

  async getHealth(): Promise<Health> {
    const response = await fetch(`${API_URL}/metrics/health`);
    if (!response.ok) throw new Error('Failed to fetch health');
    return response.json();
  },

  createEventStream(): EventSource {
    return new EventSource(`${API_URL}/events/stream`);
  },
};

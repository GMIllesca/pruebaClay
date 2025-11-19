export interface IMetricsSnapshot {
  totalEvents: number;
  eventsPerMinute: number;
  eventsByType: Record<string, number>;
  averageProcessingTime: number;
  timestamp: Date;
}

export interface IHealthStatus {
  status: 'healthy' | 'degraded' | 'unhealthy';
  kafka: boolean;
  mongodb: boolean;
  uptime: number;
  lastEventAt?: Date;
}

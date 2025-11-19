export class MetricsResponseDto {
  totalEvents!: number;
  eventsPerMinute!: number;
  eventsByType!: Record<string, number>;
  averageProcessingTime!: number;
  timestamp!: Date;
}

export class HealthResponseDto {
  status!: 'healthy' | 'degraded' | 'unhealthy';
  kafka!: boolean;
  mongodb!: boolean;
  uptime!: number;
  lastEventAt?: Date;
}

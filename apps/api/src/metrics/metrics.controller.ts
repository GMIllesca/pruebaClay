import { Controller, Get, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiQuery } from '@nestjs/swagger';
import { MetricsService } from './metrics.service';

@ApiTags('metrics')
@Controller('metrics')
export class MetricsController {
  constructor(private readonly metricsService: MetricsService) {}

  @Get()
  @ApiOperation({ summary: 'Get current metrics snapshot' })
  @ApiResponse({ status: 200, description: 'Metrics data' })
  async getMetrics() {
    return this.metricsService.getMetrics();
  }

  @Get('health')
  @ApiOperation({ summary: 'Get system health status' })
  @ApiResponse({ status: 200, description: 'Health status' })
  async getHealth() {
    return this.metricsService.getHealth();
  }

  @Get('timeline')
  @ApiOperation({ summary: 'Get events count over time' })
  @ApiQuery({ name: 'startTime', required: true, type: Number })
  @ApiQuery({ name: 'endTime', required: true, type: Number })
  @ApiQuery({
    name: 'interval',
    required: false,
    type: Number,
    description: 'Interval in ms (default 60000)',
  })
  @ApiResponse({ status: 200, description: 'Timeline data' })
  async getTimeline(
    @Query('startTime') startTime: number,
    @Query('endTime') endTime: number,
    @Query('interval') interval?: number,
  ) {
    return this.metricsService.getEventsByTimeRange(
      Number(startTime),
      Number(endTime),
      interval ? Number(interval) : undefined,
    );
  }
}

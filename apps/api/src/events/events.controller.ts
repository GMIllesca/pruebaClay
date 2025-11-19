import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  Sse,
  MessageEvent,
  HttpStatus,
  HttpCode,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiQuery } from '@nestjs/swagger';
import { Observable, map } from 'rxjs';
import { EventsService } from './events.service';
import { CreateEventDto, QueryFiltersDto, BatchCreateEventDto } from 'shared-lib';

@ApiTags('events')
@Controller('events')
export class EventsController {
  constructor(private readonly eventsService: EventsService) {}

  @Post()
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiOperation({ summary: 'Create a new event' })
  @ApiResponse({ status: 202, description: 'Event queued for processing' })
  async create(@Body() createEventDto: CreateEventDto) {
    return this.eventsService.create(createEventDto);
  }

  @Post('batch')
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiOperation({ summary: 'Create multiple events in batch' })
  @ApiResponse({ status: 202, description: 'Events queued for processing' })
  async createBatch(@Body() batchDto: BatchCreateEventDto) {
    return this.eventsService.createBatch(batchDto.events);
  }

  @Get()
  @ApiOperation({ summary: 'Get all events with filters' })
  @ApiQuery({ name: 'eventType', required: false })
  @ApiQuery({ name: 'userId', required: false })
  @ApiQuery({ name: 'startTime', required: false, type: Number })
  @ApiQuery({ name: 'endTime', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'offset', required: false, type: Number })
  @ApiResponse({ status: 200, description: 'List of events' })
  async findAll(@Query() filters: QueryFiltersDto) {
    return this.eventsService.findAll(filters);
  }

  @Get('stream')
  @Sse()
  @ApiOperation({ summary: 'Subscribe to real-time event stream (SSE)' })
  @ApiResponse({ status: 200, description: 'SSE stream of events' })
  stream(): Observable<MessageEvent> {
    return this.eventsService.getEventStream().pipe(
      map((event) => ({
        data: JSON.stringify(event),
        type: 'event',
        id: event._id?.toString(),
      })),
    );
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get event by ID' })
  @ApiResponse({ status: 200, description: 'Event details' })
  @ApiResponse({ status: 404, description: 'Event not found' })
  async findOne(@Param('id') id: string) {
    return this.eventsService.findOne(id);
  }
}

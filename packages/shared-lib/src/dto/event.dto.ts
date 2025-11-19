import {
  IsEnum,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  Min,
  IsArray,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { EventType } from '../enums/event.enum';

export class CreateEventDto {
  @IsEnum(EventType)
  eventType!: EventType;

  @IsString()
  userId!: string;

  @IsNumber()
  @Min(0)
  timestamp!: number;

  @IsOptional()
  @IsObject()
  metadata?: Record<string, unknown>;
}

export class EventResponseDto {
  id!: string;
  eventType!: string;
  userId!: string;
  timestamp!: number;
  metadata?: Record<string, unknown>;
  status!: string;
  processedAt?: Date;
  createdAt!: Date;
}

export class BatchCreateEventDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateEventDto)
  events!: CreateEventDto[];
}

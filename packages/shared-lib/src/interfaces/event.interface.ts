import { EventStatus, EventType } from '../enums/event.enum';

export interface IEventMetadata {
  page?: string;
  action?: string;
  value?: number;
  [key: string]: unknown;
}

export interface IEvent {
  eventType: EventType;
  userId: string;
  timestamp: number;
  metadata?: IEventMetadata;
}

export interface IEventDocument extends IEvent {
  _id: string;
  status: EventStatus;
  processedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

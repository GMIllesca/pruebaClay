import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';
import { EventType, EventStatus } from 'shared-lib';

export type EventDocument = Event &
  Document & {
    createdAt: Date;
    updatedAt: Date;
  };

@Schema({ timestamps: true, collection: 'events' })
export class Event {
  @Prop({ type: String, enum: Object.values(EventType), required: true, index: true })
  eventType!: EventType;

  @Prop({ required: true, index: true })
  userId!: string;

  @Prop({ required: true, index: true })
  timestamp!: number;

  @Prop({ type: Object, default: {} })
  metadata!: Record<string, unknown>;

  @Prop({
    type: String,
    enum: Object.values(EventStatus),
    default: EventStatus.PENDING,
    index: true,
  })
  status!: EventStatus;

  @Prop({ type: Date })
  processedAt?: Date;
}

export const EventSchemaFactory = SchemaFactory.createForClass(Event);

// Compound indexes for efficient queries
EventSchemaFactory.index({ timestamp: -1, eventType: 1 });
EventSchemaFactory.index({ userId: 1, timestamp: -1 });
EventSchemaFactory.index({ createdAt: -1 });

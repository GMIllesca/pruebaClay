import { Schema, Document, model } from 'mongoose';
import { EventStatus, EventType } from '../enums/event.enum';

export interface EventDocument extends Document {
  eventType: EventType;
  userId: string;
  timestamp: number;
  metadata?: Record<string, unknown>;
  status: EventStatus;
  processedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export const EventSchema = new Schema<EventDocument>(
  {
    eventType: {
      type: String,
      enum: Object.values(EventType),
      required: true,
      index: true,
    },
    userId: {
      type: String,
      required: true,
      index: true,
    },
    timestamp: {
      type: Number,
      required: true,
      index: true,
    },
    metadata: {
      type: Schema.Types.Mixed,
      default: {},
    },
    status: {
      type: String,
      enum: Object.values(EventStatus),
      default: EventStatus.PENDING,
      index: true,
    },
    processedAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
    collection: 'events',
  },
);

// Compound indexes for efficient queries
EventSchema.index({ timestamp: -1, eventType: 1 });
EventSchema.index({ userId: 1, timestamp: -1 });
EventSchema.index({ createdAt: -1 });

export const EventModel = model<EventDocument>('Event', EventSchema);

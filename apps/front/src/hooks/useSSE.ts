'use client';

import { useEffect, useState, useCallback } from 'react';
import { api, Event } from '@/lib/api';

export function useSSE(maxEvents: number = 50) {
  const [events, setEvents] = useState<Event[]>([]);
  const [isConnected, setIsConnected] = useState(false);

  const addEvent = useCallback(
    (event: Event) => {
      setEvents((prev) => {
        const newEvents = [event, ...prev];
        return newEvents.slice(0, maxEvents);
      });
    },
    [maxEvents],
  );

  useEffect(() => {
    const eventSource = api.createEventStream();

    eventSource.onopen = () => {
      setIsConnected(true);
    };

    eventSource.onmessage = (e) => {
      try {
        const event = JSON.parse(e.data) as Event;
        addEvent(event);
      } catch (error) {
        console.error('Failed to parse SSE event:', error);
      }
    };

    eventSource.onerror = () => {
      setIsConnected(false);
    };

    return () => {
      eventSource.close();
      setIsConnected(false);
    };
  }, [addEvent]);

  return { events, isConnected };
}

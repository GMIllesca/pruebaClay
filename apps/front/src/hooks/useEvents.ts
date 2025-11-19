'use client';

import { useQuery } from '@tanstack/react-query';
import { api, EventFilters, Event } from '@/lib/api';

export function useEvents(filters?: EventFilters) {
  return useQuery({
    queryKey: ['events', filters],
    queryFn: () => api.getEvents(filters),
    refetchInterval: 5000,
  });
}

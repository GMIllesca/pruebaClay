'use client';

import { EventList } from '@/components/EventList';
import { MetricsChart } from '@/components/MetricsChart';
import { EventFilters } from '@/components/EventFilters';
import { HealthStatus } from '@/components/HealthStatus';
import { useMetrics } from '@/hooks/useMetrics';
import { useState } from 'react';
import { EventType } from 'shared-lib/dist/frontend';

export default function Home() {
  const { data: metrics, isLoading } = useMetrics();
  const [filters, setFilters] = useState<{
    eventType?: EventType;
    startTime?: number;
    endTime?: number;
  }>({});

  return (
    <main className="min-h-screen p-8 bg-gray-50">
      <div className="max-w-7xl mx-auto">
        <header className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Events Dashboard</h1>
          <p className="text-gray-600">Real-time event processing system</p>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-sm font-medium text-gray-500">Total Events</h3>
            <p className="text-3xl font-bold text-gray-900">
              {isLoading ? '...' : metrics?.totalEvents.toLocaleString()}
            </p>
          </div>
          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-sm font-medium text-gray-500">Events/min</h3>
            <p className="text-3xl font-bold text-blue-600">
              {isLoading ? '...' : metrics?.eventsPerMinute}
            </p>
          </div>
          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-sm font-medium text-gray-500">Avg Processing</h3>
            <p className="text-3xl font-bold text-green-600">
              {isLoading ? '...' : `${metrics?.averageProcessingTime}ms`}
            </p>
          </div>
          <HealthStatus />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold mb-4">Events by Type</h2>
            <MetricsChart data={metrics?.eventsByType} />
          </div>
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold mb-4">Filters</h2>
            <EventFilters filters={filters} onFiltersChange={setFilters} />
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-lg font-semibold mb-4">Real-time Events</h2>
          <EventList filters={filters} />
        </div>
      </div>
    </main>
  );
}

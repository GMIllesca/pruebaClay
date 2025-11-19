'use client';

import { EventType } from 'shared-lib/dist/frontend';

interface EventFiltersProps {
  filters: {
    eventType?: EventType;
    startTime?: number;
    endTime?: number;
  };
  onFiltersChange: (filters: {
    eventType?: EventType;
    startTime?: number;
    endTime?: number;
  }) => void;
}

export function EventFilters({ filters, onFiltersChange }: EventFiltersProps) {
  const eventTypes = Object.values(EventType);

  const handleEventTypeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const value = e.target.value;
    onFiltersChange({
      ...filters,
      eventType: value ? (value as EventType) : undefined,
    });
  };

  const handleTimeRangeChange = (range: string) => {
    const now = Date.now();
    let startTime: number | undefined;

    switch (range) {
      case '1h':
        startTime = now - 60 * 60 * 1000;
        break;
      case '6h':
        startTime = now - 6 * 60 * 60 * 1000;
        break;
      case '24h':
        startTime = now - 24 * 60 * 60 * 1000;
        break;
      case '7d':
        startTime = now - 7 * 24 * 60 * 60 * 1000;
        break;
      default:
        startTime = undefined;
    }

    onFiltersChange({
      ...filters,
      startTime,
      endTime: startTime ? now : undefined,
    });
  };

  const clearFilters = () => {
    onFiltersChange({});
  };

  return (
    <div className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Event Type
        </label>
        <select
          value={filters.eventType || ''}
          onChange={handleEventTypeChange}
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="">All types</option>
          {eventTypes.map((type) => (
            <option key={type} value={type}>
              {type.replace('_', ' ')}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Time Range
        </label>
        <div className="flex gap-2">
          {['1h', '6h', '24h', '7d'].map((range) => (
            <button
              key={range}
              onClick={() => handleTimeRangeChange(range)}
              className={`px-3 py-1 text-sm rounded ${
                filters.startTime
                  ? 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              {range}
            </button>
          ))}
        </div>
      </div>

      <button
        onClick={clearFilters}
        className="w-full px-4 py-2 text-sm text-gray-600 bg-gray-100 rounded-md hover:bg-gray-200"
      >
        Clear Filters
      </button>
    </div>
  );
}

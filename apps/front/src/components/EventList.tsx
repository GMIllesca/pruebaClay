'use client';

import { useEvents } from '@/hooks/useEvents';
import { useSSE } from '@/hooks/useSSE';
import { EventFilters as Filters } from '@/lib/api';
import { EventType } from 'shared-lib/dist/frontend';

interface EventListProps {
  filters?: {
    eventType?: EventType;
    startTime?: number;
    endTime?: number;
  };
}

export function EventList({ filters }: EventListProps) {
  const { data: historicalEvents, isLoading } = useEvents({
    ...filters,
    limit: 20,
  });
  const { events: realtimeEvents, isConnected } = useSSE(30);

  // Merge realtime and historical events
  const allEvents = realtimeEvents.length > 0 ? realtimeEvents : (historicalEvents || []);

  const formatTime = (timestamp: number) => {
    return new Date(timestamp).toLocaleTimeString();
  };

  const getEventTypeColor = (type: string) => {
    const colors: Record<string, string> = {
      click: 'bg-blue-100 text-blue-800',
      page_view: 'bg-green-100 text-green-800',
      form_submit: 'bg-purple-100 text-purple-800',
      transaction: 'bg-yellow-100 text-yellow-800',
      error: 'bg-red-100 text-red-800',
      custom: 'bg-gray-100 text-gray-800',
    };
    return colors[type] || colors.custom;
  };

  if (isLoading) {
    return <div className="text-gray-500">Loading events...</div>;
  }

  return (
    <div>
      <div className="flex items-center gap-2 mb-4">
        <span
          className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-500' : 'bg-red-500'}`}
        />
        <span className="text-sm text-gray-500">
          {isConnected ? 'Connected to stream' : 'Disconnected'}
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                Time
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                Type
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                User ID
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                Metadata
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                Status
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {allEvents.map((event) => (
              <tr key={event._id} className="hover:bg-gray-50">
                <td className="px-4 py-3 text-sm text-gray-900">
                  {formatTime(event.timestamp)}
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`px-2 py-1 text-xs font-medium rounded ${getEventTypeColor(event.eventType)}`}
                  >
                    {event.eventType}
                  </span>
                </td>
                <td className="px-4 py-3 text-sm text-gray-500 font-mono">
                  {event.userId}
                </td>
                <td className="px-4 py-3 text-sm text-gray-500">
                  {event.metadata ? JSON.stringify(event.metadata) : '-'}
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`px-2 py-1 text-xs rounded ${
                      event.status === 'processed'
                        ? 'bg-green-100 text-green-800'
                        : 'bg-yellow-100 text-yellow-800'
                    }`}
                  >
                    {event.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {allEvents.length === 0 && (
          <div className="text-center py-8 text-gray-500">
            No events to display
          </div>
        )}
      </div>
    </div>
  );
}

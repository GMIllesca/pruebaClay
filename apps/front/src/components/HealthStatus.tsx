'use client';

import { useHealth } from '@/hooks/useMetrics';

export function HealthStatus() {
  const { data: health, isLoading } = useHealth();

  const getStatusColor = (status?: string) => {
    switch (status) {
      case 'healthy':
        return 'text-green-600';
      case 'degraded':
        return 'text-yellow-600';
      case 'unhealthy':
        return 'text-red-600';
      default:
        return 'text-gray-600';
    }
  };

  const formatUptime = (seconds?: number) => {
    if (!seconds) return '0s';
    if (seconds < 60) return `${seconds}s`;
    if (seconds < 3600) return `${Math.floor(seconds / 60)}m`;
    return `${Math.floor(seconds / 3600)}h`;
  };

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <h3 className="text-sm font-medium text-gray-500">System Health</h3>
      {isLoading ? (
        <p className="text-3xl font-bold text-gray-400">...</p>
      ) : (
        <>
          <p className={`text-3xl font-bold capitalize ${getStatusColor(health?.status)}`}>
            {health?.status}
          </p>
          <div className="mt-2 space-y-1 text-xs text-gray-500">
            <div className="flex items-center gap-2">
              <span
                className={`w-2 h-2 rounded-full ${health?.kafka ? 'bg-green-500' : 'bg-red-500'}`}
              />
              Kafka
            </div>
            <div className="flex items-center gap-2">
              <span
                className={`w-2 h-2 rounded-full ${health?.mongodb ? 'bg-green-500' : 'bg-red-500'}`}
              />
              MongoDB
            </div>
            <div className="text-gray-400">
              Uptime: {formatUptime(health?.uptime)}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

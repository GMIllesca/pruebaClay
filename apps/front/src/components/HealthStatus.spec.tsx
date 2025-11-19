import { render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { HealthStatus } from './HealthStatus';

// Mock the useHealth hook
jest.mock('@/hooks/useMetrics', () => ({
  useHealth: () => ({
    data: {
      status: 'healthy',
      kafka: true,
      mongodb: true,
      uptime: 3600,
    },
    isLoading: false,
  }),
}));

describe('HealthStatus', () => {
  const queryClient = new QueryClient();

  const renderComponent = () =>
    render(
      <QueryClientProvider client={queryClient}>
        <HealthStatus />
      </QueryClientProvider>,
    );

  it('should render health status', () => {
    renderComponent();
    expect(screen.getByText('System Health')).toBeInTheDocument();
    expect(screen.getByText('healthy')).toBeInTheDocument();
  });

  it('should show Kafka status', () => {
    renderComponent();
    expect(screen.getByText('Kafka')).toBeInTheDocument();
  });

  it('should show MongoDB status', () => {
    renderComponent();
    expect(screen.getByText('MongoDB')).toBeInTheDocument();
  });

  it('should format uptime correctly', () => {
    renderComponent();
    expect(screen.getByText('Uptime: 1h')).toBeInTheDocument();
  });
});

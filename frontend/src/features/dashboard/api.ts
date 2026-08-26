import { apiRequest } from '../../shared/api';
import type { Ticket } from '../tickets/api';

export interface DashboardResponse {
  tickets: Ticket[];
  counts_by_status: Record<string, number>;
  counts_by_priority: Record<string, { name: string; count: number }>;
}

export function getDashboard(token: string): Promise<DashboardResponse> {
  return apiRequest<DashboardResponse>('/api/dashboard', { method: 'GET' }, token);
}

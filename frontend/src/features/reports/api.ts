import { apiRequest } from '../../shared/api';

export interface Period {
  from: string;
  to: string;
}

export interface TicketVolumeReport {
  period: Period;
  total: number;
  by_status: Record<string, number>;
  by_category: { category_id: string; name: string; count: number }[];
  by_priority: { priority_id: string; name: string; count: number }[];
}

export interface SlaBucket {
  met: number;
  breached: number;
  undetermined: number;
  met_pct: number | null;
  avg_minutes: number | null;
}

export interface SlaPerformanceReport {
  period: Period;
  response: SlaBucket;
  resolution: SlaBucket;
}

export interface AgentPerformanceRow {
  agent_id: string;
  agent_name: string;
  is_active: boolean;
  tickets_closed: number;
  avg_handle_time_minutes: number | null;
  sla_compliance_pct: number | null;
}

export interface AgentPerformanceReport {
  period: Period;
  agents: AgentPerformanceRow[];
}

export interface CsatTrendPoint {
  period_label: string;
  average_rating: number;
  count: number;
}

export interface CsatReport {
  period: Period;
  average_rating: number | null;
  total_ratings: number;
  trend: CsatTrendPoint[];
}

export interface ReportOrgFilters {
  department_id?: string;
  branch_id?: string;
}

function buildQuery(from?: string, to?: string, orgFilters?: ReportOrgFilters): string {
  const params = new URLSearchParams();
  if (from) params.set('from', from);
  if (to) params.set('to', to);
  if (orgFilters?.department_id) params.set('department_id', orgFilters.department_id);
  if (orgFilters?.branch_id) params.set('branch_id', orgFilters.branch_id);
  const qs = params.toString();
  return qs ? `?${qs}` : '';
}

export function getTicketVolumeReport(
  token: string,
  from?: string,
  to?: string,
  orgFilters?: ReportOrgFilters,
): Promise<TicketVolumeReport> {
  return apiRequest<TicketVolumeReport>(`/api/reports/ticket-volume${buildQuery(from, to, orgFilters)}`, { method: 'GET' }, token);
}

export function getSlaPerformanceReport(
  token: string,
  from?: string,
  to?: string,
  orgFilters?: ReportOrgFilters,
): Promise<SlaPerformanceReport> {
  return apiRequest<SlaPerformanceReport>(`/api/reports/sla-performance${buildQuery(from, to, orgFilters)}`, { method: 'GET' }, token);
}

export function getAgentPerformanceReport(
  token: string,
  from?: string,
  to?: string,
  orgFilters?: ReportOrgFilters,
): Promise<AgentPerformanceReport> {
  return apiRequest<AgentPerformanceReport>(`/api/reports/agent-performance${buildQuery(from, to, orgFilters)}`, { method: 'GET' }, token);
}

export function getCsatReport(
  token: string,
  from?: string,
  to?: string,
  orgFilters?: ReportOrgFilters,
): Promise<CsatReport> {
  return apiRequest<CsatReport>(`/api/reports/csat${buildQuery(from, to, orgFilters)}`, { method: 'GET' }, token);
}

import { apiRequest } from '../../shared/api';

export interface PriorityRef {
  id: string;
  name: string;
}

export interface CategoryRef {
  id: string;
  name: string;
}

export interface SlaPolicy {
  id: string;
  priority: PriorityRef;
  category: CategoryRef | null;
  response_minutes: number;
  resolution_minutes: number;
  is_active: boolean;
  created_at: string;
}

export interface SlaPolicyCreatePayload {
  priority_id: string;
  category_id?: string | null;
  response_minutes: number;
  resolution_minutes: number;
}

export function listSlaPolicies(token: string, includeInactive = false): Promise<{ items: SlaPolicy[] }> {
  return apiRequest<{ items: SlaPolicy[] }>(
    `/api/sla-policies${includeInactive ? '?include_inactive=true' : ''}`,
    { method: 'GET' },
    token,
  );
}

export function createSlaPolicy(token: string, payload: SlaPolicyCreatePayload): Promise<SlaPolicy> {
  return apiRequest<SlaPolicy>('/api/sla-policies', {
    method: 'POST',
    body: JSON.stringify(payload),
  }, token);
}

export function setSlaPolicyActive(token: string, id: string, isActive: boolean): Promise<SlaPolicy> {
  return apiRequest<SlaPolicy>(`/api/sla-policies/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({ is_active: isActive }),
  }, token);
}

import { apiRequest } from '../../shared/api';

export interface PermissionOut {
  id: string;
  code: string;
  description: string;
}

export interface RoleOut {
  id: string;
  name: string;
  description: string | null;
  is_active: boolean;
  permissions: PermissionOut[];
}

export interface RoleCreatePayload {
  name: string;
  description?: string | null;
  permission_ids: string[];
}

export interface RoleUpdatePayload {
  name?: string;
  description?: string | null;
  is_active?: boolean;
  permission_ids?: string[];
}

export function listRoles(token: string): Promise<{ items: RoleOut[] }> {
  return apiRequest<{ items: RoleOut[] }>('/api/roles', { method: 'GET' }, token);
}

export function createRole(token: string, payload: RoleCreatePayload): Promise<RoleOut> {
  return apiRequest<RoleOut>('/api/roles', {
    method: 'POST',
    body: JSON.stringify(payload),
  }, token);
}

export function updateRole(token: string, id: string, payload: RoleUpdatePayload): Promise<RoleOut> {
  return apiRequest<RoleOut>(`/api/roles/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  }, token);
}

export function listPermissions(token: string): Promise<{ items: PermissionOut[] }> {
  return apiRequest<{ items: PermissionOut[] }>('/api/permissions', { method: 'GET' }, token);
}

export function getUserRoles(token: string, userId: string): Promise<{ items: RoleOut[] }> {
  return apiRequest<{ items: RoleOut[] }>(`/api/users/${userId}/roles`, { method: 'GET' }, token);
}

export function putUserRoles(token: string, userId: string, roleIds: string[]): Promise<{ items: RoleOut[] }> {
  return apiRequest<{ items: RoleOut[] }>(`/api/users/${userId}/roles`, {
    method: 'PUT',
    body: JSON.stringify({ role_ids: roleIds }),
  }, token);
}

export interface AuditLogEntryOut {
  id: string;
  entity_type: string;
  entity_id: string;
  action: string;
  actor_id: string | null;
  actor_name_snapshot: string;
  changes: Record<string, { before: unknown; after: unknown }> | null;
  created_at: string;
}

export interface AuditLogFilters {
  entity_type?: string;
  entity_id?: string;
  actor_id?: string;
  date_from?: string;
  date_to?: string;
  page?: number;
  page_size?: number;
}

function buildQuery(filters: AuditLogFilters = {}): string {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') params.set(key, String(value));
  });
  const qs = params.toString();
  return qs ? `?${qs}` : '';
}

export function listAuditLog(
  token: string,
  filters?: AuditLogFilters,
): Promise<{ items: AuditLogEntryOut[]; total: number }> {
  return apiRequest<{ items: AuditLogEntryOut[]; total: number }>(
    `/api/audit-log${buildQuery(filters)}`,
    { method: 'GET' },
    token,
  );
}

// --- API Keys ---

export interface ApiKeyOut {
  id: string;
  name: string;
  key_prefix: string;
  is_active: boolean;
  last_used_at: string | null;
  created_at: string;
}

export interface ApiKeyCreateOut extends ApiKeyOut {
  token: string;
}

export function listApiKeys(token: string): Promise<{ items: ApiKeyOut[] }> {
  return apiRequest<{ items: ApiKeyOut[] }>('/api/api-keys', { method: 'GET' }, token);
}

export function createApiKey(token: string, name: string): Promise<ApiKeyCreateOut> {
  return apiRequest<ApiKeyCreateOut>('/api/api-keys', {
    method: 'POST',
    body: JSON.stringify({ name }),
  }, token);
}

export function revokeApiKey(token: string, id: string): Promise<ApiKeyOut> {
  return apiRequest<ApiKeyOut>(`/api/api-keys/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({ is_active: false }),
  }, token);
}

// --- ERP Sync ---

export interface ErpSyncRunOut {
  id: string;
  status: string;
  started_at: string;
  finished_at: string | null;
  created_count: number;
  updated_count: number;
  skipped_count: number;
  errors: unknown[] | null;
}

export function triggerErpSync(token: string): Promise<ErpSyncRunOut> {
  return apiRequest<ErpSyncRunOut>('/api/erp-sync-runs', { method: 'POST' }, token);
}

export function listErpSyncRuns(
  token: string,
  page = 1,
  pageSize = 50,
): Promise<{ items: ErpSyncRunOut[]; total: number }> {
  return apiRequest<{ items: ErpSyncRunOut[]; total: number }>(
    `/api/erp-sync-runs?page=${page}&page_size=${pageSize}`,
    { method: 'GET' },
    token,
  );
}

export function getErpSyncRun(token: string, id: string): Promise<ErpSyncRunOut> {
  return apiRequest<ErpSyncRunOut>(`/api/erp-sync-runs/${id}`, { method: 'GET' }, token);
}

// --- Webhooks ---

export type WebhookEventType = 'ticket.created' | 'ticket.closed' | 'ticket.escalated';

export const WEBHOOK_EVENT_TYPES: WebhookEventType[] = [
  'ticket.created',
  'ticket.closed',
  'ticket.escalated',
];

export interface WebhookRegistrationOut {
  id: string;
  target_url: string;
  event_types: string[];
  is_active: boolean;
  created_at: string;
}

export interface WebhookDeliveryOut {
  id: string;
  event_type: string;
  ticket_id: string;
  status: string;
  attempt_count: number;
  last_attempted_at: string | null;
  last_response_status: number | null;
  last_error: string | null;
  created_at: string;
}

export function listWebhooks(token: string): Promise<{ items: WebhookRegistrationOut[] }> {
  return apiRequest<{ items: WebhookRegistrationOut[] }>('/api/webhooks', { method: 'GET' }, token);
}

export function createWebhook(
  token: string,
  targetUrl: string,
  eventTypes: WebhookEventType[],
): Promise<WebhookRegistrationOut> {
  return apiRequest<WebhookRegistrationOut>('/api/webhooks', {
    method: 'POST',
    body: JSON.stringify({ target_url: targetUrl, event_types: eventTypes }),
  }, token);
}

export function updateWebhook(
  token: string,
  id: string,
  payload: { is_active?: boolean; event_types?: WebhookEventType[] },
): Promise<WebhookRegistrationOut> {
  return apiRequest<WebhookRegistrationOut>(`/api/webhooks/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  }, token);
}

export function listWebhookDeliveries(
  token: string,
  webhookId: string,
  page = 1,
  pageSize = 50,
): Promise<{ items: WebhookDeliveryOut[]; total: number }> {
  return apiRequest<{ items: WebhookDeliveryOut[]; total: number }>(
    `/api/webhooks/${webhookId}/deliveries?page=${page}&page_size=${pageSize}`,
    { method: 'GET' },
    token,
  );
}

// --- Branding ---

export interface BrandingOut {
  logo_url: string | null;
  primary_color_hex: string | null;
  updated_at: string;
}

export function getBranding(): Promise<BrandingOut> {
  return apiRequest<BrandingOut>('/api/branding', { method: 'GET' });
}

export interface BrandingUpdatePayload {
  logo?: File | null;
  primary_color_hex?: string | null;
  remove_logo?: boolean;
  remove_color?: boolean;
}

export function updateBranding(token: string, payload: BrandingUpdatePayload): Promise<BrandingOut> {
  const formData = new FormData();
  if (payload.logo) formData.append('logo', payload.logo);
  if (payload.primary_color_hex !== undefined && payload.primary_color_hex !== null) {
    formData.append('primary_color_hex', payload.primary_color_hex);
  }
  if (payload.remove_logo) formData.append('remove_logo', 'true');
  if (payload.remove_color) formData.append('remove_color', 'true');
  return apiRequest<BrandingOut>('/api/branding', {
    method: 'PATCH',
    body: formData,
  }, token);
}

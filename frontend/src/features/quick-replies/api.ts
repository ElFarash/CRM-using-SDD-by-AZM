import { apiRequest } from '../../shared/api';

export interface QuickReply {
  id: string;
  title: string;
  body: string;
  is_active: boolean;
  created_at: string;
}

export function createQuickReply(token: string, title: string, body: string): Promise<QuickReply> {
  return apiRequest<QuickReply>('/api/quick-replies', {
    method: 'POST',
    body: JSON.stringify({ title, body }),
  }, token);
}

export function listQuickReplies(token: string, includeInactive = false): Promise<{ items: QuickReply[] }> {
  return apiRequest<{ items: QuickReply[] }>(
    `/api/quick-replies${includeInactive ? '?include_inactive=true' : ''}`,
    { method: 'GET' },
    token,
  );
}

export function deleteQuickReply(token: string, id: string): Promise<void> {
  return apiRequest<void>(`/api/quick-replies/${id}`, { method: 'DELETE' }, token);
}

export function setQuickReplyActive(token: string, id: string, isActive: boolean): Promise<QuickReply> {
  return apiRequest<QuickReply>(`/api/quick-replies/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({ is_active: isActive }),
  }, token);
}

import { apiRequest } from '../../shared/api';

export type NotificationType = 'assignment' | 'sla_breach' | 'escalation';

export interface Notification {
  id: string;
  type: NotificationType;
  message: string;
  ticket_id: string | null;
  is_read: boolean;
  created_at: string;
}

export function listNotifications(
  token: string,
  unreadOnly?: boolean,
): Promise<{ items: Notification[]; unread_count: number }> {
  const query = unreadOnly ? '?unread_only=true' : '';
  return apiRequest<{ items: Notification[]; unread_count: number }>(
    `/api/notifications${query}`,
    { method: 'GET' },
    token,
  );
}

export function markNotificationRead(token: string, id: string, isRead: boolean): Promise<Notification> {
  return apiRequest<Notification>(`/api/notifications/${id}/read`, {
    method: 'PATCH',
    body: JSON.stringify({ is_read: isRead }),
  }, token);
}

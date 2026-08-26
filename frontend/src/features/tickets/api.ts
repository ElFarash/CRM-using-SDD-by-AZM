import { apiRequest } from '../../shared/api';

export type TicketStatus = 'open' | 'in_progress' | 'resolved' | 'closed';
export type TicketEventType = 'created' | 'status_changed' | 'assigned' | 'priority_changed' | 'escalated';

export interface AuthorRef {
  id: string;
  full_name: string;
}

export interface TicketCategory {
  id: string;
  name: string;
  code: string;
  is_active: boolean;
}

export interface TicketPriority {
  id: string;
  name: string;
  code: string;
  sort_order: number;
  is_active: boolean;
}

export interface CustomerRef {
  id: string;
  name: string;
}

export interface Ticket {
  id: string;
  title: string;
  description: string | null;
  status: TicketStatus;
  is_escalated: boolean;
  category: TicketCategory;
  priority: TicketPriority;
  customer: CustomerRef;
  assignee: AuthorRef | null;
  department_id: string | null;
  branch_id: string | null;
  response_due_at: string | null;
  resolution_due_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface TicketEvent {
  id: string;
  ticket_id: string;
  event_type: TicketEventType;
  description: string;
  actor: AuthorRef;
  created_at: string;
}

export interface TicketCreatePayload {
  title: string;
  description?: string | null;
  category_id: string;
  priority_id: string;
  customer_id: string;
  department_id?: string | null;
  branch_id?: string | null;
}

export interface TicketListFilters {
  q?: string;
  status?: TicketStatus;
  category_id?: string;
  priority_id?: string;
  assignee_id?: string;
  customer_id?: string;
  department_id?: string;
  branch_id?: string;
}

function buildQuery(filters: TicketListFilters = {}): string {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value) params.set(key, value);
  });
  const qs = params.toString();
  return qs ? `?${qs}` : '';
}

export function createTicket(token: string, payload: TicketCreatePayload): Promise<Ticket> {
  return apiRequest<Ticket>('/api/tickets', {
    method: 'POST',
    body: JSON.stringify(payload),
  }, token);
}

export function listTickets(token: string, filters?: TicketListFilters): Promise<{ items: Ticket[] }> {
  return apiRequest<{ items: Ticket[] }>(`/api/tickets${buildQuery(filters)}`, { method: 'GET' }, token);
}

export function getTicket(token: string, id: string): Promise<Ticket> {
  return apiRequest<Ticket>(`/api/tickets/${id}`, { method: 'GET' }, token);
}

export function assignTicket(token: string, id: string, assigneeId: string): Promise<Ticket> {
  return apiRequest<Ticket>(`/api/tickets/${id}/assignment`, {
    method: 'PATCH',
    body: JSON.stringify({ assignee_id: assigneeId }),
  }, token);
}

export function changeTicketStatus(token: string, id: string, status: TicketStatus): Promise<Ticket> {
  return apiRequest<Ticket>(`/api/tickets/${id}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  }, token);
}

export function setTicketEscalation(token: string, id: string, isEscalated: boolean): Promise<Ticket> {
  return apiRequest<Ticket>(`/api/tickets/${id}/escalation`, {
    method: 'PATCH',
    body: JSON.stringify({ is_escalated: isEscalated }),
  }, token);
}

export function listTicketEvents(token: string, ticketId: string): Promise<{ items: TicketEvent[] }> {
  return apiRequest<{ items: TicketEvent[] }>(`/api/tickets/${ticketId}/events`, { method: 'GET' }, token);
}

export interface TicketComment {
  id: string;
  ticket_id: string;
  text: string;
  author: AuthorRef;
  created_at: string;
}

export function addTicketComment(token: string, ticketId: string, text: string): Promise<TicketComment> {
  return apiRequest<TicketComment>(`/api/tickets/${ticketId}/comments`, {
    method: 'POST',
    body: JSON.stringify({ text }),
  }, token);
}

export function listTicketComments(token: string, ticketId: string): Promise<{ items: TicketComment[] }> {
  return apiRequest<{ items: TicketComment[] }>(`/api/tickets/${ticketId}/comments`, { method: 'GET' }, token);
}

export type ChannelType = 'email' | 'whatsapp' | 'sms' | 'live_chat' | 'web_form';
export type ChannelDirection = 'inbound' | 'outbound';
export type DeliveryStatus = 'received' | 'sent' | 'failed' | 'logged';

export interface ChannelMessage {
  id: string;
  ticket_id: string;
  channel_type: ChannelType;
  direction: ChannelDirection;
  body: string;
  delivery_status: DeliveryStatus;
  actor: AuthorRef | null;
  created_at: string;
}

export function getTicketThread(token: string, ticketId: string): Promise<{ items: ChannelMessage[] }> {
  return apiRequest<{ items: ChannelMessage[] }>(`/api/tickets/${ticketId}/thread`, { method: 'GET' }, token);
}

export function replyToTicket(token: string, ticketId: string, body: string): Promise<ChannelMessage> {
  return apiRequest<ChannelMessage>(`/api/tickets/${ticketId}/reply`, {
    method: 'POST',
    body: JSON.stringify({ body }),
  }, token);
}

export interface ArticleRef {
  id: string;
  title: string;
}

export interface TicketSuggestedResource {
  id: string;
  ticket_id: string;
  article: ArticleRef;
  linked_by: AuthorRef;
  linked_at: string;
}

export function linkArticleToTicket(
  token: string,
  ticketId: string,
  articleId: string,
): Promise<TicketSuggestedResource> {
  return apiRequest<TicketSuggestedResource>(`/api/tickets/${ticketId}/resources`, {
    method: 'POST',
    body: JSON.stringify({ article_id: articleId }),
  }, token);
}

export function listTicketResources(
  token: string,
  ticketId: string,
): Promise<{ items: TicketSuggestedResource[] }> {
  return apiRequest<{ items: TicketSuggestedResource[] }>(`/api/tickets/${ticketId}/resources`, { method: 'GET' }, token);
}

export function unlinkArticleFromTicket(token: string, ticketId: string, resourceId: string): Promise<void> {
  return apiRequest<void>(`/api/tickets/${ticketId}/resources/${resourceId}`, { method: 'DELETE' }, token);
}

export interface UserRef {
  id: string;
  full_name: string;
  email: string;
}

export function listUsers(token: string): Promise<{ items: UserRef[] }> {
  return apiRequest<{ items: UserRef[] }>('/api/users', { method: 'GET' }, token);
}

export function listTicketCategories(
  token: string,
  includeInactive = false,
): Promise<{ items: TicketCategory[] }> {
  return apiRequest<{ items: TicketCategory[] }>(
    `/api/ticket-categories${includeInactive ? '?include_inactive=true' : ''}`,
    { method: 'GET' },
    token,
  );
}

export function createTicketCategory(token: string, name: string, code: string): Promise<TicketCategory> {
  return apiRequest<TicketCategory>('/api/ticket-categories', {
    method: 'POST',
    body: JSON.stringify({ name, code }),
  }, token);
}

export function deleteTicketCategory(token: string, id: string): Promise<void> {
  return apiRequest<void>(`/api/ticket-categories/${id}`, { method: 'DELETE' }, token);
}

export function setTicketCategoryActive(token: string, id: string, isActive: boolean): Promise<TicketCategory> {
  return apiRequest<TicketCategory>(`/api/ticket-categories/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({ is_active: isActive }),
  }, token);
}

export function listTicketPriorities(
  token: string,
  includeInactive = false,
): Promise<{ items: TicketPriority[] }> {
  return apiRequest<{ items: TicketPriority[] }>(
    `/api/ticket-priorities${includeInactive ? '?include_inactive=true' : ''}`,
    { method: 'GET' },
    token,
  );
}

export function createTicketPriority(
  token: string,
  name: string,
  code: string,
  sortOrder: number,
): Promise<TicketPriority> {
  return apiRequest<TicketPriority>('/api/ticket-priorities', {
    method: 'POST',
    body: JSON.stringify({ name, code, sort_order: sortOrder }),
  }, token);
}

export function deleteTicketPriority(token: string, id: string): Promise<void> {
  return apiRequest<void>(`/api/ticket-priorities/${id}`, { method: 'DELETE' }, token);
}

export function setTicketPriorityActive(token: string, id: string, isActive: boolean): Promise<TicketPriority> {
  return apiRequest<TicketPriority>(`/api/ticket-priorities/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({ is_active: isActive }),
  }, token);
}

import { apiRequest } from '../../shared/api';

export type TicketStatus = 'open' | 'in_progress' | 'resolved' | 'closed';

export interface PortalCustomer {
  id: string;
  email: string;
  name: string;
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
  customer: PortalCustomer;
}

export interface PortalChannelMessage {
  id: string;
  direction: 'inbound' | 'outbound';
  body: string;
  author: string | null;
  created_at: string;
}

export interface PortalTicketSummary {
  id: string;
  title: string;
  status: TicketStatus;
  created_at: string;
  updated_at: string;
}

export interface PortalTicket {
  id: string;
  title: string;
  description: string | null;
  status: TicketStatus;
  created_at: string;
  updated_at: string;
  thread: PortalChannelMessage[];
  csat_rating: number | null;
  csat_comment: string | null;
  csat_submitted_at: string | null;
}

export interface PortalArticleCategory {
  id: string;
  name: string;
}

export interface PortalArticleSummary {
  id: string;
  title: string;
  category: PortalArticleCategory;
}

export interface PortalArticle {
  id: string;
  title: string;
  body: string;
  category: PortalArticleCategory;
  tags: string[];
}

export function signup(email: string, password: string, name: string): Promise<TokenResponse> {
  return apiRequest<TokenResponse>('/api/portal/auth/signup', {
    method: 'POST',
    body: JSON.stringify({ email, password, name }),
  });
}

export function login(email: string, password: string): Promise<TokenResponse> {
  return apiRequest<TokenResponse>('/api/portal/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
}

export function logout(token: string): Promise<void> {
  return apiRequest<void>('/api/portal/auth/logout', { method: 'POST' }, token);
}

export function me(token: string): Promise<PortalCustomer> {
  return apiRequest<PortalCustomer>('/api/portal/auth/me', { method: 'GET' }, token);
}

export function submitTicket(token: string, title: string, description: string): Promise<PortalTicket> {
  return apiRequest<PortalTicket>(
    '/api/portal/tickets',
    { method: 'POST', body: JSON.stringify({ title, description }) },
    token,
  );
}

export function listMyTickets(token: string): Promise<{ items: PortalTicketSummary[] }> {
  return apiRequest<{ items: PortalTicketSummary[] }>('/api/portal/tickets', { method: 'GET' }, token);
}

export function getMyTicket(token: string, id: string): Promise<PortalTicket> {
  return apiRequest<PortalTicket>(`/api/portal/tickets/${id}`, { method: 'GET' }, token);
}

export function replyToTicket(token: string, id: string, body: string): Promise<PortalTicket> {
  return apiRequest<PortalTicket>(
    `/api/portal/tickets/${id}/reply`,
    { method: 'POST', body: JSON.stringify({ body }) },
    token,
  );
}

export function submitRating(
  token: string,
  id: string,
  rating: number,
  comment: string | null,
): Promise<PortalTicket> {
  return apiRequest<PortalTicket>(
    `/api/portal/tickets/${id}/rating`,
    { method: 'POST', body: JSON.stringify({ rating, comment }) },
    token,
  );
}

export function listKbArticles(token: string, q?: string): Promise<{ items: PortalArticleSummary[] }> {
  const qs = q ? `?q=${encodeURIComponent(q)}` : '';
  return apiRequest<{ items: PortalArticleSummary[] }>(`/api/portal/kb/articles${qs}`, { method: 'GET' }, token);
}

export function getKbArticle(token: string, id: string): Promise<PortalArticle> {
  return apiRequest<PortalArticle>(`/api/portal/kb/articles/${id}`, { method: 'GET' }, token);
}

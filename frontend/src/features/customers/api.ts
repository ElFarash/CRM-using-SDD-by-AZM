import { apiDownload, apiRequest } from '../../shared/api';

export interface AuthorOut {
  id: string;
  full_name: string;
}

export interface Customer {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  company: string | null;
  department_id: string | null;
  branch_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface CustomerCreatePayload {
  name: string;
  email?: string | null;
  phone?: string | null;
  company?: string | null;
  department_id?: string | null;
  branch_id?: string | null;
}

export interface CustomerUpdatePayload {
  name?: string;
  email?: string | null;
  phone?: string | null;
  company?: string | null;
  department_id?: string | null;
  branch_id?: string | null;
}

export interface CustomerNote {
  id: string;
  customer_id: string;
  text: string;
  author: AuthorOut;
  created_at: string;
}

export interface CustomerAttachment {
  id: string;
  customer_id: string;
  original_filename: string;
  content_type: string;
  size_bytes: number;
  uploader: AuthorOut;
  created_at: string;
}

export interface CustomerInteraction {
  id: string;
  customer_id: string;
  description: string;
  author: AuthorOut;
  created_at: string;
}

export function createCustomer(token: string, payload: CustomerCreatePayload): Promise<Customer> {
  return apiRequest<Customer>('/api/customers', {
    method: 'POST',
    body: JSON.stringify(payload),
  }, token);
}

export interface CustomerListFilters {
  q?: string;
  department_id?: string;
  branch_id?: string;
}

function buildCustomerQuery(filters: CustomerListFilters = {}): string {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value) params.set(key, value);
  });
  const qs = params.toString();
  return qs ? `?${qs}` : '';
}

export function listCustomers(token: string, filters?: CustomerListFilters): Promise<{ items: Customer[] }> {
  return apiRequest<{ items: Customer[] }>(`/api/customers${buildCustomerQuery(filters)}`, { method: 'GET' }, token);
}

export function getCustomer(token: string, id: string): Promise<Customer> {
  return apiRequest<Customer>(`/api/customers/${id}`, { method: 'GET' }, token);
}

export function updateCustomer(token: string, id: string, payload: CustomerUpdatePayload): Promise<Customer> {
  return apiRequest<Customer>(`/api/customers/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  }, token);
}

export function addNote(token: string, customerId: string, text: string): Promise<CustomerNote> {
  return apiRequest<CustomerNote>(`/api/customers/${customerId}/notes`, {
    method: 'POST',
    body: JSON.stringify({ text }),
  }, token);
}

export function listNotes(token: string, customerId: string): Promise<{ items: CustomerNote[] }> {
  return apiRequest<{ items: CustomerNote[] }>(`/api/customers/${customerId}/notes`, { method: 'GET' }, token);
}

export function uploadAttachment(token: string, customerId: string, file: File): Promise<CustomerAttachment> {
  const formData = new FormData();
  formData.append('file', file);
  return apiRequest<CustomerAttachment>(`/api/customers/${customerId}/attachments`, {
    method: 'POST',
    body: formData,
  }, token);
}

export function listAttachments(token: string, customerId: string): Promise<{ items: CustomerAttachment[] }> {
  return apiRequest<{ items: CustomerAttachment[] }>(`/api/customers/${customerId}/attachments`, { method: 'GET' }, token);
}

/** Downloads an attachment with the auth header attached (the backend route requires a bearer token, so a plain <a href> can't reach it). */
export function downloadAttachment(
  token: string,
  customerId: string,
  attachmentId: string,
): Promise<{ blob: Blob; filename: string }> {
  return apiDownload(`/api/customers/${customerId}/attachments/${attachmentId}/download`, token);
}

export function addInteraction(token: string, customerId: string, description: string): Promise<CustomerInteraction> {
  return apiRequest<CustomerInteraction>(`/api/customers/${customerId}/interactions`, {
    method: 'POST',
    body: JSON.stringify({ description }),
  }, token);
}

export function listInteractions(token: string, customerId: string): Promise<{ items: CustomerInteraction[] }> {
  return apiRequest<{ items: CustomerInteraction[] }>(`/api/customers/${customerId}/interactions`, { method: 'GET' }, token);
}

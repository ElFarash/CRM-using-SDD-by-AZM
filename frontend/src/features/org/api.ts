import { apiRequest } from '../../shared/api';

export interface OrgAssignmentWarning {
  assigned_user_count: number;
  open_ticket_count: number;
}

export interface OrgItem {
  id: string;
  name: string;
  code: string;
  is_active: boolean;
  assigned_user_count: number;
  open_ticket_count: number;
  warning: OrgAssignmentWarning | null;
}

interface ListResponse {
  items: OrgItem[];
}

export function listDepartments(token: string, includeInactive = false): Promise<ListResponse> {
  return apiRequest<ListResponse>(
    `/api/org/departments${includeInactive ? '?include_inactive=true' : ''}`,
    { method: 'GET' },
    token,
  );
}

export function listBranches(token: string, includeInactive = false): Promise<ListResponse> {
  return apiRequest<ListResponse>(
    `/api/org/branches${includeInactive ? '?include_inactive=true' : ''}`,
    { method: 'GET' },
    token,
  );
}

export function createDepartment(token: string, name: string, code: string): Promise<OrgItem> {
  return apiRequest<OrgItem>('/api/org/departments', {
    method: 'POST',
    body: JSON.stringify({ name, code }),
  }, token);
}

export function createBranch(token: string, name: string, code: string): Promise<OrgItem> {
  return apiRequest<OrgItem>('/api/org/branches', {
    method: 'POST',
    body: JSON.stringify({ name, code }),
  }, token);
}

export function setDepartmentActive(token: string, id: string, isActive: boolean): Promise<OrgItem> {
  return apiRequest<OrgItem>(`/api/org/departments/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({ is_active: isActive }),
  }, token);
}

export function setBranchActive(token: string, id: string, isActive: boolean): Promise<OrgItem> {
  return apiRequest<OrgItem>(`/api/org/branches/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({ is_active: isActive }),
  }, token);
}

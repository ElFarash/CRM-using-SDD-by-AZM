import { apiRequest } from '../../shared/api';

export interface TicketRef {
  id: string;
  title: string;
}

export interface CustomerRef {
  id: string;
  name: string;
}

export interface Task {
  id: string;
  title: string;
  due_date: string;
  is_complete: boolean;
  ticket: TicketRef | null;
  customer: CustomerRef | null;
  created_at: string;
  updated_at: string;
}

export interface TaskCreatePayload {
  title: string;
  due_date: string;
  ticket_id?: string | null;
  customer_id?: string | null;
}

export function createTask(token: string, payload: TaskCreatePayload): Promise<Task> {
  return apiRequest<Task>('/api/tasks', {
    method: 'POST',
    body: JSON.stringify(payload),
  }, token);
}

export function listTasks(token: string): Promise<{ items: Task[] }> {
  return apiRequest<{ items: Task[] }>('/api/tasks', { method: 'GET' }, token);
}

export function setTaskCompletion(token: string, id: string, isComplete: boolean): Promise<Task> {
  return apiRequest<Task>(`/api/tasks/${id}/completion`, {
    method: 'PATCH',
    body: JSON.stringify({ is_complete: isComplete }),
  }, token);
}

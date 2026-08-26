import { apiRequest } from '../../shared/api';

export interface PublicTicketPayload {
  name: string;
  contact: string;
  description: string;
}

export function submitPublicTicket(payload: PublicTicketPayload): Promise<{ ticket_id: string }> {
  return apiRequest<{ ticket_id: string }>('/api/public/tickets', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { getTicket, type Ticket } from './api';
import { ChannelThread } from './ChannelThread';
import { CustomerInfoPanel } from './CustomerInfoPanel';
import { TaskList } from '../tasks/TaskList';
import { TicketAssignmentControl } from './TicketAssignmentControl';
import { TicketComments } from './TicketComments';
import { SuggestedResources } from './SuggestedResources';
import { TicketHistory } from './TicketHistory';
import { TicketStatusControl } from './TicketStatusControl';

export function TicketDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { t } = useTranslation();
  const { token } = useAuth();

  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchTicket = async () => {
    if (!token || !id) return;
    setIsLoading(true);
    setError(null);
    try {
      const data = await getTicket(token, id);
      setTicket(data);
    } catch (err: any) {
      setError(err.message || t('tickets.loadDetailError'));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchTicket();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, id]);

  if (isLoading) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 text-center text-gray-500">
        {t('tickets.loading')}
      </div>
    );
  }

  if (error || !ticket) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-8">
        <Link to="/tickets" className="text-sm text-gray-500 hover:text-gray-700">
          <span className="inline-block rtl:rotate-180">&larr;</span> {t('tickets.backToList')}
        </Link>
        <div className="mt-4 rounded-lg bg-red-50 p-6 text-red-700">
          {error || t('tickets.notFound')}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="mb-6">
        <Link to="/tickets" className="text-sm text-gray-500 hover:text-gray-700">
          <span className="inline-block rtl:rotate-180">&larr;</span> {t('tickets.backToList')}
        </Link>
      </div>

      <div className="mb-6 flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-gray-900">
            {ticket.is_escalated && <span className="me-2 text-red-600">&#9650;</span>}
            {ticket.title}
          </h1>
          <div className="mt-1 text-sm text-gray-500">{ticket.customer.name}</div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <div className="mb-6 rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold uppercase text-gray-500">
                  {t('tickets.fields.category')}
                </label>
                <p className="mt-1 text-base font-medium text-gray-900">{ticket.category.name}</p>
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase text-gray-500">
                  {t('tickets.fields.priority')}
                </label>
                <p className="mt-1 text-base font-medium text-gray-900">{ticket.priority.name}</p>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold uppercase text-gray-500">
                  {t('tickets.fields.description')}
                </label>
                <p className="mt-1 whitespace-pre-wrap text-sm text-gray-700">
                  {ticket.description || t('tickets.none')}
                </p>
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase text-gray-500">
                  {t('tickets.fields.createdAt')}
                </label>
                <p className="mt-1 text-sm text-gray-600">{new Date(ticket.created_at).toLocaleString()}</p>
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase text-gray-500">
                  {t('tickets.fields.updatedAt')}
                </label>
                <p className="mt-1 text-sm text-gray-600">{new Date(ticket.updated_at).toLocaleString()}</p>
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase text-gray-500">
                  {t('tickets.sla.responseDue')}
                </label>
                <p className="mt-1 text-sm text-gray-600">
                  {ticket.response_due_at ? new Date(ticket.response_due_at).toLocaleString() : t('tickets.none')}
                </p>
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase text-gray-500">
                  {t('tickets.sla.resolutionDue')}
                </label>
                <p className="mt-1 text-sm text-gray-600">
                  {ticket.resolution_due_at ? new Date(ticket.resolution_due_at).toLocaleString() : t('tickets.none')}
                </p>
              </div>
            </div>
          </div>

          <div className="mb-6">
            <TicketStatusControl ticket={ticket} onUpdated={setTicket} />
          </div>

          <div className="mb-6">
            <TicketAssignmentControl ticket={ticket} onUpdated={setTicket} />
          </div>

          <div className="mb-6">
            <TaskList contextTicketId={ticket.id} contextCustomerId={ticket.customer.id} compact />
          </div>

          <div className="mb-6">
            <ChannelThread ticketId={ticket.id} />
          </div>

          <div className="mb-6">
            <TicketComments ticketId={ticket.id} />
          </div>

          <TicketHistory ticketId={ticket.id} />
        </div>

        <div className="flex flex-col gap-6">
          <CustomerInfoPanel customerId={ticket.customer.id} currentTicketId={ticket.id} />
          <SuggestedResources ticketId={ticket.id} />
        </div>
      </div>
    </div>
  );
}

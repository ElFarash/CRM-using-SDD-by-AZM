import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { listMyTickets, type PortalTicketSummary } from './api';
import { usePortalAuth } from './PortalAuthContext';

const STATUS_STYLES: Record<string, string> = {
  open: 'bg-blue-100 text-blue-800',
  in_progress: 'bg-yellow-100 text-yellow-800',
  resolved: 'bg-green-100 text-green-800',
  closed: 'bg-gray-100 text-gray-800',
};

export function MyTicketsPage() {
  const { t } = useTranslation();
  const { token } = usePortalAuth();
  const [tickets, setTickets] = useState<PortalTicketSummary[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    setIsLoading(true);
    listMyTickets(token)
      .then((res) => setTickets(res.items))
      .catch((err) => setError(err.message || t('portal.tickets.loadError')))
      .finally(() => setIsLoading(false));
  }, [token]);

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-extrabold text-gray-900">{t('portal.tickets.myTicketsTitle')}</h1>
        <Link
          to="/portal/tickets/new"
          className="self-start rounded-md bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
        >
          {t('portal.tickets.submitButton')}
        </Link>
      </div>

      {error && <div className="mb-4 rounded-md bg-red-50 p-3 text-sm text-red-700">{error}</div>}

      {isLoading ? (
        <div className="p-8 text-center text-sm text-gray-500">{t('portal.tickets.loading')}</div>
      ) : tickets.length === 0 ? (
        <div className="rounded-xl border border-gray-200 bg-white p-8 text-center text-sm text-gray-500">
          {t('portal.tickets.noTickets')}
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {tickets.map((ticket) => (
            <Link
              key={ticket.id}
              to={`/portal/tickets/${ticket.id}`}
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-gray-200 bg-white px-4 py-3 shadow-sm hover:border-blue-300"
            >
              <span className="break-words font-medium text-gray-900">{ticket.title}</span>
              <span
                className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATUS_STYLES[ticket.status] || ''}`}
              >
                {t(`portal.tickets.status.${ticket.status}`)}
              </span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

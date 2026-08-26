import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../auth/AuthContext';
import { listTicketEvents, type TicketEvent } from './api';

interface Props {
  ticketId: string;
}

export function TicketHistory({ ticketId }: Props) {
  const { t } = useTranslation();
  const { token } = useAuth();

  const [events, setEvents] = useState<TicketEvent[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    setIsLoading(true);
    setError(null);
    listTicketEvents(token, ticketId)
      .then((res) => setEvents(res.items))
      .catch((err) => setError(err.message || t('tickets.history.loadError')))
      .finally(() => setIsLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, ticketId]);

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
      <h3 className="mb-4 text-lg font-bold text-gray-900">{t('tickets.history.title')}</h3>

      {error && <div className="mb-4 rounded-md bg-red-50 p-3 text-sm text-red-700">{error}</div>}

      {isLoading ? (
        <div className="p-8 text-center text-gray-500">{t('tickets.history.loading')}</div>
      ) : (
        <div className="flex flex-col gap-3">
          {events.map((event) => (
            <div key={event.id} className="rounded-lg border border-gray-200 bg-gray-50 p-3.5">
              <p className="text-sm text-gray-800">{event.description}</p>
              <div className="mt-1 text-xs text-gray-500">
                {t('tickets.history.by', {
                  author: event.actor.full_name,
                  date: new Date(event.created_at).toLocaleString(),
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

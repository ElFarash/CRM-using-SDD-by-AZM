import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { TaskList } from '../tasks/TaskList';
import { getDashboard, type DashboardResponse } from './api';

function StatusBadge({ status, t }: { status: string; t: (key: string) => string }) {
  const colors: Record<string, string> = {
    open: 'bg-blue-50 text-blue-700 border-blue-200',
    in_progress: 'bg-amber-50 text-amber-700 border-amber-200',
    resolved: 'bg-green-50 text-green-700 border-green-200',
    closed: 'bg-gray-100 text-gray-600 border-gray-200',
  };
  return (
    <span className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${colors[status] || ''}`}>
      {t(`tickets.status.${status}`)}
    </span>
  );
}

export function DashboardPage() {
  const { t } = useTranslation();
  const { token } = useAuth();
  const navigate = useNavigate();

  const [data, setData] = useState<DashboardResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    setIsLoading(true);
    setError(null);
    getDashboard(token)
      .then(setData)
      .catch((err) => setError(err.message || t('dashboard.loadError')))
      .finally(() => setIsLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">{t('dashboard.title')}</h1>
        <p className="mt-1 text-gray-500">{t('dashboard.subtitle')}</p>
      </div>

      {error && <div className="mb-4 rounded-lg bg-red-50 p-4 text-red-700">{error}</div>}

      {isLoading ? (
        <div className="p-12 text-center text-gray-500">{t('dashboard.loading')}</div>
      ) : data ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <div className="mb-6 rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
              <h2 className="mb-4 text-lg font-bold text-gray-900">{t('dashboard.myTickets')}</h2>
              {data.tickets.length === 0 ? (
                <div className="rounded-lg border border-dashed border-gray-300 bg-gray-50 p-8 text-center">
                  <p className="font-semibold text-gray-600">{t('dashboard.noTickets')}</p>
                  <p className="mt-1 text-sm text-gray-400">{t('dashboard.noTicketsHint')}</p>
                </div>
              ) : (
                <div className="flex flex-col gap-2">
                  {data.tickets.map((ticket) => (
                    <div
                      key={ticket.id}
                      onClick={() => navigate(`/tickets/${ticket.id}`)}
                      className="flex cursor-pointer flex-wrap items-center justify-between gap-2 rounded-lg border border-gray-200 px-4 py-3 hover:bg-gray-50"
                    >
                      <div className="min-w-0 break-words">
                        <div className="font-semibold text-gray-900">
                          {ticket.is_escalated && <span className="me-1.5 text-red-600">&#9650;</span>}
                          {ticket.title}
                        </div>
                        <div className="text-sm text-gray-500">{ticket.customer.name}</div>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-sm text-gray-500">{ticket.priority.name}</span>
                        <StatusBadge status={ticket.status} t={t} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <TaskList />
          </div>

          <div>
            <div className="mb-6 rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
              <h3 className="mb-3 text-sm font-bold uppercase text-gray-500">{t('dashboard.byStatus')}</h3>
              <div className="flex flex-col gap-2">
                {Object.entries(data.counts_by_status).map(([status, count]) => (
                  <div key={status} className="flex items-center justify-between text-sm">
                    <span className="text-gray-700">{t(`tickets.status.${status}`)}</span>
                    <span className="font-semibold text-gray-900">{count}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
              <h3 className="mb-3 text-sm font-bold uppercase text-gray-500">{t('dashboard.byPriority')}</h3>
              <div className="flex flex-col gap-2">
                {Object.values(data.counts_by_priority).map((p) => (
                  <div key={p.name} className="flex items-center justify-between text-sm">
                    <span className="text-gray-700">{p.name}</span>
                    <span className="font-semibold text-gray-900">{p.count}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

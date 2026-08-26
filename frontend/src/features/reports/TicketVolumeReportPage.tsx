import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useAuth } from '../auth/AuthContext';
import { getTicketVolumeReport, type ReportOrgFilters, type TicketVolumeReport } from './api';
import { DateRangePicker, defaultDateRange, type DateRange } from './DateRangePicker';

export function TicketVolumeReportPage() {
  const { t } = useTranslation();
  const { token } = useAuth();
  const [range, setRange] = useState<DateRange>(defaultDateRange());
  const [orgFilters, setOrgFilters] = useState<ReportOrgFilters>({});
  const [report, setReport] = useState<TicketVolumeReport | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    setIsLoading(true);
    setError(null);
    getTicketVolumeReport(token, range.from, range.to, orgFilters)
      .then(setReport)
      .catch((err) => setError(err.message || t('reports.common.loadError')))
      .finally(() => setIsLoading(false));
  }, [token, range, orgFilters]);

  const statusData = report
    ? Object.entries(report.by_status).map(([status, count]) => ({ name: status, count }))
    : [];

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <h1 className="mb-6 text-2xl font-extrabold text-gray-900">{t('reports.ticketVolume.title')}</h1>
      <DateRangePicker value={range} onChange={setRange} orgFilters={orgFilters} onOrgFiltersChange={setOrgFilters} />

      {error && <div className="mb-4 rounded-md bg-red-50 p-3 text-sm text-red-700">{error}</div>}

      {isLoading ? (
        <div className="p-8 text-center text-sm text-gray-500">{t('reports.common.loading')}</div>
      ) : !report || report.total === 0 ? (
        <div className="rounded-xl border border-gray-200 bg-white p-8 text-center text-sm text-gray-500">
          {t('reports.common.noData')}
        </div>
      ) : (
        <div className="flex flex-col gap-6">
          <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
            <div className="text-sm font-semibold uppercase text-gray-500">{t('reports.ticketVolume.total')}</div>
            <div className="mt-1 text-3xl font-extrabold text-gray-900">{report.total}</div>
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
            <h3 className="mb-4 text-lg font-bold text-gray-900">{t('reports.ticketVolume.byStatus')}</h3>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={statusData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="count" fill="#2563eb" />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
              <h3 className="mb-3 text-lg font-bold text-gray-900">{t('reports.ticketVolume.byCategory')}</h3>
              <div className="flex flex-col gap-1">
                {report.by_category.map((c) => (
                  <div key={c.category_id} className="flex justify-between text-sm">
                    <span className="text-gray-700">{c.name}</span>
                    <span className="font-semibold text-gray-900">{c.count}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
              <h3 className="mb-3 text-lg font-bold text-gray-900">{t('reports.ticketVolume.byPriority')}</h3>
              <div className="flex flex-col gap-1">
                {report.by_priority.map((p) => (
                  <div key={p.priority_id} className="flex justify-between text-sm">
                    <span className="text-gray-700">{p.name}</span>
                    <span className="font-semibold text-gray-900">{p.count}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

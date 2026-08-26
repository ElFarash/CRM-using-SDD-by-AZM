import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useAuth } from '../auth/AuthContext';
import {
  getAgentPerformanceReport,
  getCsatReport,
  getSlaPerformanceReport,
  getTicketVolumeReport,
  type AgentPerformanceReport,
  type CsatReport,
  type ReportOrgFilters,
  type SlaPerformanceReport,
  type TicketVolumeReport,
} from './api';
import { DateRangePicker, defaultDateRange, type DateRange } from './DateRangePicker';

interface DashboardData {
  volume: TicketVolumeReport;
  sla: SlaPerformanceReport;
  agents: AgentPerformanceReport;
  csat: CsatReport;
}

export function ManagementDashboardPage() {
  const { t } = useTranslation();
  const { token } = useAuth();
  const [range, setRange] = useState<DateRange>(defaultDateRange());
  const [orgFilters, setOrgFilters] = useState<ReportOrgFilters>({});
  const [data, setData] = useState<DashboardData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    setIsLoading(true);
    setError(null);
    Promise.all([
      getTicketVolumeReport(token, range.from, range.to, orgFilters),
      getSlaPerformanceReport(token, range.from, range.to, orgFilters),
      getAgentPerformanceReport(token, range.from, range.to, orgFilters),
      getCsatReport(token, range.from, range.to, orgFilters),
    ])
      .then(([volume, sla, agents, csat]) => setData({ volume, sla, agents, csat }))
      .catch((err) => setError(err.message || t('reports.common.loadError')))
      .finally(() => setIsLoading(false));
  }, [token, range, orgFilters]);

  const statusData = data
    ? Object.entries(data.volume.by_status).map(([status, count]) => ({ name: status, count }))
    : [];

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="mb-1 text-2xl font-extrabold text-gray-900">{t('reports.dashboard.title')}</h1>
      <p className="mb-6 text-sm text-gray-500">{t('reports.dashboard.subtitle')}</p>
      <DateRangePicker value={range} onChange={setRange} orgFilters={orgFilters} onOrgFiltersChange={setOrgFilters} />

      {error && <div className="mb-4 rounded-md bg-red-50 p-3 text-sm text-red-700">{error}</div>}

      {isLoading ? (
        <div className="p-8 text-center text-sm text-gray-500">{t('reports.common.loading')}</div>
      ) : !data ? null : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
            <h3 className="mb-3 text-lg font-bold text-gray-900">{t('reports.ticketVolume.title')}</h3>
            {data.volume.total === 0 ? (
              <p className="text-sm text-gray-500">{t('reports.common.noData')}</p>
            ) : (
              <>
                <div className="mb-3 text-2xl font-extrabold text-gray-900">{data.volume.total}</div>
                <ResponsiveContainer width="100%" height={180}>
                  <BarChart data={statusData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" fontSize={11} />
                    <YAxis allowDecimals={false} fontSize={11} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#2563eb" />
                  </BarChart>
                </ResponsiveContainer>
              </>
            )}
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
            <h3 className="mb-3 text-lg font-bold text-gray-900">{t('reports.slaPerformance.title')}</h3>
            {data.sla.response.met_pct === null && data.sla.resolution.met_pct === null ? (
              <p className="text-sm text-gray-500">{t('reports.common.noData')}</p>
            ) : (
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <div className="text-xs text-gray-500">{t('reports.slaPerformance.response')}</div>
                  <div className="text-2xl font-extrabold text-gray-900">
                    {data.sla.response.met_pct !== null ? `${data.sla.response.met_pct}%` : t('reports.agentPerformance.noValue')}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-gray-500">{t('reports.slaPerformance.resolution')}</div>
                  <div className="text-2xl font-extrabold text-gray-900">
                    {data.sla.resolution.met_pct !== null ? `${data.sla.resolution.met_pct}%` : t('reports.agentPerformance.noValue')}
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
            <h3 className="mb-3 text-lg font-bold text-gray-900">{t('reports.agentPerformance.title')}</h3>
            {data.agents.agents.length === 0 ? (
              <p className="text-sm text-gray-500">{t('reports.common.noData')}</p>
            ) : (
              <div className="flex flex-col gap-1">
                {data.agents.agents.slice(0, 5).map((a) => (
                  <div key={a.agent_id} className="flex justify-between text-sm">
                    <span className="text-gray-700">{a.agent_name}</span>
                    <span className="font-semibold text-gray-900">{a.tickets_closed}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
            <h3 className="mb-3 text-lg font-bold text-gray-900">{t('reports.csat.title')}</h3>
            {data.csat.total_ratings === 0 ? (
              <p className="text-sm text-gray-500">{t('reports.csat.noRatings')}</p>
            ) : (
              <>
                <div className="text-2xl font-extrabold text-gray-900">{data.csat.average_rating} / 5</div>
                <div className="text-sm text-gray-500">
                  {data.csat.total_ratings} {t('reports.csat.totalRatings').toLowerCase()}
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

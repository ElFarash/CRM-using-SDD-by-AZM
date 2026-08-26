import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useAuth } from '../auth/AuthContext';
import { getAgentPerformanceReport, type AgentPerformanceReport, type ReportOrgFilters } from './api';
import { DateRangePicker, defaultDateRange, type DateRange } from './DateRangePicker';

export function AgentPerformanceReportPage() {
  const { t } = useTranslation();
  const { token } = useAuth();
  const [range, setRange] = useState<DateRange>(defaultDateRange());
  const [orgFilters, setOrgFilters] = useState<ReportOrgFilters>({});
  const [report, setReport] = useState<AgentPerformanceReport | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    setIsLoading(true);
    setError(null);
    getAgentPerformanceReport(token, range.from, range.to, orgFilters)
      .then(setReport)
      .catch((err) => setError(err.message || t('reports.common.loadError')))
      .finally(() => setIsLoading(false));
  }, [token, range, orgFilters]);

  const chartData = report
    ? report.agents.map((a) => ({ name: a.agent_name, count: a.tickets_closed }))
    : [];

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <h1 className="mb-6 text-2xl font-extrabold text-gray-900">{t('reports.agentPerformance.title')}</h1>
      <DateRangePicker value={range} onChange={setRange} orgFilters={orgFilters} onOrgFiltersChange={setOrgFilters} />

      {error && <div className="mb-4 rounded-md bg-red-50 p-3 text-sm text-red-700">{error}</div>}

      {isLoading ? (
        <div className="p-8 text-center text-sm text-gray-500">{t('reports.common.loading')}</div>
      ) : !report || report.agents.length === 0 ? (
        <div className="rounded-xl border border-gray-200 bg-white p-8 text-center text-sm text-gray-500">
          {t('reports.common.noData')}
        </div>
      ) : (
        <div className="flex flex-col gap-6">
          <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="count" fill="#2563eb" />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white shadow-sm">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 text-start text-xs font-semibold uppercase text-gray-500">
                  <th className="px-4 py-3">{t('reports.agentPerformance.agent')}</th>
                  <th className="px-4 py-3">{t('reports.agentPerformance.ticketsClosed')}</th>
                  <th className="px-4 py-3">{t('reports.agentPerformance.avgHandleTime')}</th>
                  <th className="px-4 py-3">{t('reports.agentPerformance.slaCompliance')}</th>
                </tr>
              </thead>
              <tbody>
                {report.agents.map((agent) => (
                  <tr key={agent.agent_id} className="border-b border-gray-100 last:border-0">
                    <td className="px-4 py-3 font-medium text-gray-900">
                      {agent.agent_name}
                      {!agent.is_active && (
                        <span className="ms-2 text-xs text-gray-400">{t('reports.agentPerformance.inactive')}</span>
                      )}
                    </td>
                    <td className="px-4 py-3">{agent.tickets_closed}</td>
                    <td className="px-4 py-3">
                      {agent.avg_handle_time_minutes ?? t('reports.agentPerformance.noValue')}
                    </td>
                    <td className="px-4 py-3">
                      {agent.sla_compliance_pct !== null
                        ? `${agent.sla_compliance_pct}%`
                        : t('reports.agentPerformance.noValue')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

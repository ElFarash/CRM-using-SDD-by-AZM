import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useAuth } from '../auth/AuthContext';
import { getCsatReport, type CsatReport, type ReportOrgFilters } from './api';
import { DateRangePicker, defaultDateRange, type DateRange } from './DateRangePicker';

export function CsatReportPage() {
  const { t } = useTranslation();
  const { token } = useAuth();
  const [range, setRange] = useState<DateRange>(defaultDateRange());
  const [orgFilters, setOrgFilters] = useState<ReportOrgFilters>({});
  const [report, setReport] = useState<CsatReport | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    setIsLoading(true);
    setError(null);
    getCsatReport(token, range.from, range.to, orgFilters)
      .then(setReport)
      .catch((err) => setError(err.message || t('reports.common.loadError')))
      .finally(() => setIsLoading(false));
  }, [token, range, orgFilters]);

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <h1 className="mb-6 text-2xl font-extrabold text-gray-900">{t('reports.csat.title')}</h1>
      <DateRangePicker value={range} onChange={setRange} orgFilters={orgFilters} onOrgFiltersChange={setOrgFilters} />

      {error && <div className="mb-4 rounded-md bg-red-50 p-3 text-sm text-red-700">{error}</div>}

      {isLoading ? (
        <div className="p-8 text-center text-sm text-gray-500">{t('reports.common.loading')}</div>
      ) : !report || report.total_ratings === 0 ? (
        <div className="rounded-xl border border-gray-200 bg-white p-8 text-center text-sm text-gray-500">
          {t('reports.csat.noRatings')}
        </div>
      ) : (
        <div className="flex flex-col gap-6">
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
            <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
              <div className="text-sm font-semibold uppercase text-gray-500">{t('reports.csat.averageRating')}</div>
              <div className="mt-1 text-3xl font-extrabold text-gray-900">{report.average_rating} / 5</div>
            </div>
            <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
              <div className="text-sm font-semibold uppercase text-gray-500">{t('reports.csat.totalRatings')}</div>
              <div className="mt-1 text-3xl font-extrabold text-gray-900">{report.total_ratings}</div>
            </div>
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
            <h3 className="mb-4 text-lg font-bold text-gray-900">{t('reports.csat.trend')}</h3>
            <ResponsiveContainer width="100%" height={250}>
              <LineChart data={report.trend}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="period_label" />
                <YAxis domain={[1, 5]} />
                <Tooltip />
                <Line type="monotone" dataKey="average_rating" stroke="#2563eb" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </div>
  );
}

import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../auth/AuthContext';
import { getSlaPerformanceReport, type ReportOrgFilters, type SlaBucket, type SlaPerformanceReport } from './api';
import { DateRangePicker, defaultDateRange, type DateRange } from './DateRangePicker';

function SlaBucketCard({ title, bucket }: { title: string; bucket: SlaBucket }) {
  const { t } = useTranslation();
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
      <h3 className="mb-3 text-lg font-bold text-gray-900">{title}</h3>
      {bucket.met_pct === null ? (
        <p className="text-sm text-gray-500">{t('reports.slaPerformance.notEnoughData')}</p>
      ) : (
        <div className="mb-3 text-3xl font-extrabold text-gray-900">{bucket.met_pct}%</div>
      )}
      <div className="grid grid-cols-3 gap-2 text-sm">
        <div>
          <div className="text-gray-500">{t('reports.slaPerformance.met')}</div>
          <div className="font-semibold text-green-700">{bucket.met}</div>
        </div>
        <div>
          <div className="text-gray-500">{t('reports.slaPerformance.breached')}</div>
          <div className="font-semibold text-red-700">{bucket.breached}</div>
        </div>
        <div>
          <div className="text-gray-500">{t('reports.slaPerformance.undetermined')}</div>
          <div className="font-semibold text-gray-500">{bucket.undetermined}</div>
        </div>
      </div>
      <div className="mt-3 text-sm text-gray-600">
        {t('reports.slaPerformance.avgMinutes')}: {bucket.avg_minutes ?? t('reports.agentPerformance.noValue')}
      </div>
    </div>
  );
}

export function SlaPerformanceReportPage() {
  const { t } = useTranslation();
  const { token } = useAuth();
  const [range, setRange] = useState<DateRange>(defaultDateRange());
  const [orgFilters, setOrgFilters] = useState<ReportOrgFilters>({});
  const [report, setReport] = useState<SlaPerformanceReport | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    setIsLoading(true);
    setError(null);
    getSlaPerformanceReport(token, range.from, range.to, orgFilters)
      .then(setReport)
      .catch((err) => setError(err.message || t('reports.common.loadError')))
      .finally(() => setIsLoading(false));
  }, [token, range, orgFilters]);

  const noData =
    report && report.response.met + report.response.breached + report.response.undetermined === 0;

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <h1 className="mb-6 text-2xl font-extrabold text-gray-900">{t('reports.slaPerformance.title')}</h1>
      <DateRangePicker value={range} onChange={setRange} orgFilters={orgFilters} onOrgFiltersChange={setOrgFilters} />

      {error && <div className="mb-4 rounded-md bg-red-50 p-3 text-sm text-red-700">{error}</div>}

      {isLoading ? (
        <div className="p-8 text-center text-sm text-gray-500">{t('reports.common.loading')}</div>
      ) : !report || noData ? (
        <div className="rounded-xl border border-gray-200 bg-white p-8 text-center text-sm text-gray-500">
          {t('reports.common.noData')}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <SlaBucketCard title={t('reports.slaPerformance.response')} bucket={report.response} />
          <SlaBucketCard title={t('reports.slaPerformance.resolution')} bucket={report.resolution} />
        </div>
      )}
    </div>
  );
}

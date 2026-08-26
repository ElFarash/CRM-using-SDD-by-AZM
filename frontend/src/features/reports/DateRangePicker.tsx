import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../auth/AuthContext';
import { listBranches, listDepartments, type OrgItem } from '../org/api';
import type { ReportOrgFilters } from './api';

export interface DateRange {
  from: string;
  to: string;
}

interface Props {
  value: DateRange;
  onChange: (range: DateRange) => void;
  orgFilters?: ReportOrgFilters;
  onOrgFiltersChange?: (filters: ReportOrgFilters) => void;
}

function isoDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function daysAgo(n: number): string {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return isoDate(d);
}

export function DateRangePicker({ value, onChange, orgFilters, onOrgFiltersChange }: Props) {
  const { t } = useTranslation();
  const { token } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const [customFrom, setCustomFrom] = useState(value.from);
  const [customTo, setCustomTo] = useState(value.to);
  const [departments, setDepartments] = useState<OrgItem[]>([]);
  const [branches, setBranches] = useState<OrgItem[]>([]);

  useEffect(() => {
    if (!token || !onOrgFiltersChange) return;
    listDepartments(token).then((res) => setDepartments(res.items)).catch(() => undefined);
    listBranches(token).then((res) => setBranches(res.items)).catch(() => undefined);
  }, [token, onOrgFiltersChange]);

  const applyPreset = (days: number) => {
    setError(null);
    const from = daysAgo(days);
    const to = isoDate(new Date());
    setCustomFrom(from);
    setCustomTo(to);
    onChange({ from, to });
  };

  const applyCustom = () => {
    if (customFrom > customTo) {
      setError(t('reports.dateRange.invalidRange'));
      return;
    }
    setError(null);
    onChange({ from: customFrom, to: customTo });
  };

  return (
    <div className="mb-6 flex flex-wrap items-end gap-3 rounded-lg border border-gray-200 bg-white p-4">
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => applyPreset(7)}
          className="rounded-md border border-gray-300 px-3 py-1.5 text-sm hover:bg-gray-100"
        >
          {t('reports.dateRange.last7')}
        </button>
        <button
          type="button"
          onClick={() => applyPreset(30)}
          className="rounded-md border border-gray-300 px-3 py-1.5 text-sm hover:bg-gray-100"
        >
          {t('reports.dateRange.last30')}
        </button>
        <button
          type="button"
          onClick={() => applyPreset(90)}
          className="rounded-md border border-gray-300 px-3 py-1.5 text-sm hover:bg-gray-100"
        >
          {t('reports.dateRange.last90')}
        </button>
      </div>
      <div className="flex items-end gap-2">
        <div>
          <label className="mb-1 block text-xs text-gray-500">{t('reports.dateRange.from')}</label>
          <input
            type="date"
            value={customFrom}
            onChange={(e) => setCustomFrom(e.target.value)}
            className="rounded-md border border-gray-300 px-2 py-1.5 text-sm"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs text-gray-500">{t('reports.dateRange.to')}</label>
          <input
            type="date"
            value={customTo}
            onChange={(e) => setCustomTo(e.target.value)}
            className="rounded-md border border-gray-300 px-2 py-1.5 text-sm"
          />
        </div>
        <button
          type="button"
          onClick={applyCustom}
          className="rounded-md bg-blue-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-blue-700"
        >
          {t('reports.dateRange.apply')}
        </button>
      </div>
      {onOrgFiltersChange && (
        <div className="flex items-end gap-2">
          <div>
            <label className="mb-1 block text-xs text-gray-500">{t('reports.orgFilters.department')}</label>
            <select
              value={orgFilters?.department_id ?? ''}
              onChange={(e) => onOrgFiltersChange({ ...orgFilters, department_id: e.target.value || undefined })}
              className="rounded-md border border-gray-300 px-2 py-1.5 text-sm"
            >
              <option value="">{t('reports.orgFilters.allDepartments')}</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs text-gray-500">{t('reports.orgFilters.branch')}</label>
            <select
              value={orgFilters?.branch_id ?? ''}
              onChange={(e) => onOrgFiltersChange({ ...orgFilters, branch_id: e.target.value || undefined })}
              className="rounded-md border border-gray-300 px-2 py-1.5 text-sm"
            >
              <option value="">{t('reports.orgFilters.allBranches')}</option>
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}
      {error && <p className="w-full text-sm text-red-600">{error}</p>}
    </div>
  );
}

export function defaultDateRange(): DateRange {
  return { from: daysAgo(30), to: isoDate(new Date()) };
}

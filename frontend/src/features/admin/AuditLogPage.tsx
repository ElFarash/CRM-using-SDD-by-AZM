import { Fragment, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { listAuditLog, type AuditLogEntryOut } from './api';

const ENTITY_TYPES = ['ticket', 'customer', 'user', 'kb_article'] as const;

export function AuditLogPage() {
  const { t } = useTranslation();
  const { token } = useAuth();

  const [entries, setEntries] = useState<AuditLogEntryOut[]>([]);
  const [total, setTotal] = useState(0);
  const [entityType, setEntityType] = useState('');
  const [actorId, setActorId] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [page, setPage] = useState(1);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const pageSize = 50;

  const refresh = () => {
    if (!token) return;
    setIsLoading(true);
    setError(null);
    listAuditLog(token, {
      entity_type: entityType || undefined,
      actor_id: actorId || undefined,
      date_from: dateFrom || undefined,
      date_to: dateTo || undefined,
      page,
      page_size: pageSize,
    })
      .then((res) => {
        setEntries(res.items);
        setTotal(res.total);
      })
      .catch((err) => setError(err.message || t('admin.auditLog.loadError')))
      .finally(() => setIsLoading(false));
  };

  useEffect(() => {
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, page]);

  const handleFilterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    refresh();
  };

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <div className="mb-6">
        <Link to="/" className="text-sm text-gray-500 hover:text-gray-700">
          <span className="inline-block rtl:rotate-180">&larr;</span> {t('admin.backToHome')}
        </Link>
        <h1 className="mt-2 text-2xl font-bold text-gray-900">{t('admin.auditLog.title')}</h1>
        <p className="mt-1 text-gray-500">{t('admin.auditLog.subtitle')}</p>
      </div>

      <form onSubmit={handleFilterSubmit} className="mb-6 grid grid-cols-1 gap-3 rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label className="mb-1 block text-xs font-semibold text-gray-600">{t('admin.auditLog.entityTypeLabel')}</label>
          <select
            value={entityType}
            onChange={(e) => setEntityType(e.target.value)}
            className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm"
          >
            <option value="">{t('admin.auditLog.allEntityTypes')}</option>
            {ENTITY_TYPES.map((et) => (
              <option key={et} value={et}>
                {t(`admin.auditLog.entityTypes.${et}`)}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-gray-600">{t('admin.auditLog.actorIdLabel')}</label>
          <input
            type="text"
            value={actorId}
            onChange={(e) => setActorId(e.target.value)}
            placeholder={t('admin.auditLog.actorIdPlaceholder')}
            className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-gray-600">{t('admin.auditLog.dateFromLabel')}</label>
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-gray-600">{t('admin.auditLog.dateToLabel')}</label>
          <input
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
          />
        </div>
        <div className="sm:col-span-2 lg:col-span-4">
          <button
            type="submit"
            className="rounded-md bg-blue-600 px-4 py-2 font-semibold text-white hover:bg-blue-700"
          >
            {t('admin.auditLog.filterButton')}
          </button>
        </div>
      </form>

      {error && <div className="mb-6 rounded-lg bg-red-50 p-4 text-red-700">{error}</div>}

      {!isLoading && entries.length === 0 ? (
        <p className="text-sm text-gray-500">{t('admin.auditLog.empty')}</p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white shadow-sm">
          <table className="w-full border-collapse text-start text-sm">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50">
                <th className="px-4 py-3 font-semibold text-gray-600">{t('admin.auditLog.actorLabel')}</th>
                <th className="px-4 py-3 font-semibold text-gray-600">{t('admin.auditLog.entityLabel')}</th>
                <th className="px-4 py-3 font-semibold text-gray-600">{t('admin.auditLog.actionLabel')}</th>
                <th className="px-4 py-3 font-semibold text-gray-600">{t('admin.auditLog.timestampLabel')}</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {entries.map((entry) => (
                <Fragment key={entry.id}>
                  <tr className="border-b border-gray-100">
                    <td className="px-4 py-3 text-gray-900">{entry.actor_name_snapshot}</td>
                    <td className="px-4 py-3 text-gray-600">
                      {t(`admin.auditLog.entityTypes.${entry.entity_type}`, entry.entity_type)} ({entry.entity_id.slice(0, 8)})
                    </td>
                    <td className="px-4 py-3 text-gray-600">{t(`admin.auditLog.actions.${entry.action}`, entry.action)}</td>
                    <td className="px-4 py-3 text-gray-600">{new Date(entry.created_at).toLocaleString()}</td>
                    <td className="px-4 py-3 text-end">
                      <button
                        type="button"
                        onClick={() => setExpandedId(expandedId === entry.id ? null : entry.id)}
                        className="text-sm font-semibold text-blue-600 hover:text-blue-700"
                      >
                        {expandedId === entry.id ? t('admin.auditLog.hideChanges') : t('admin.auditLog.viewChanges')}
                      </button>
                    </td>
                  </tr>
                  {expandedId === entry.id && (
                    <tr className="border-b border-gray-100 bg-gray-50">
                      <td colSpan={5} className="px-4 py-3">
                        <pre className="overflow-x-auto whitespace-pre-wrap text-xs text-gray-700">
                          {JSON.stringify(entry.changes, null, 2)}
                        </pre>
                      </td>
                    </tr>
                  )}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-sm text-gray-600">
        <span>{t('admin.auditLog.pageInfo', { page, totalPages })}</span>
        <div className="flex gap-2">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="rounded-md border border-gray-300 px-3 py-1.5 font-semibold text-gray-700 hover:bg-gray-100 disabled:opacity-50"
          >
            {t('admin.auditLog.prevPage')}
          </button>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="rounded-md border border-gray-300 px-3 py-1.5 font-semibold text-gray-700 hover:bg-gray-100 disabled:opacity-50"
          >
            {t('admin.auditLog.nextPage')}
          </button>
        </div>
      </div>
    </div>
  );
}

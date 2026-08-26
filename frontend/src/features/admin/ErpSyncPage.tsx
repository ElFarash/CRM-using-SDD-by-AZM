import { Fragment, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { getErpSyncRun, listErpSyncRuns, triggerErpSync, type ErpSyncRunOut } from './api';

const TERMINAL_STATUSES = new Set(['completed', 'success', 'failed', 'partial_failure', 'error']);

const isTerminal = (status: string) => TERMINAL_STATUSES.has(status) || status !== 'running';

export function ErpSyncPage() {
  const { t } = useTranslation();
  const { token } = useAuth();

  const [runs, setRuns] = useState<ErpSyncRunOut[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isTriggering, setIsTriggering] = useState(false);
  const [triggerError, setTriggerError] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [activeRunId, setActiveRunId] = useState<string | null>(null);

  const pageSize = 20;
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const refresh = () => {
    if (!token) return;
    setIsLoading(true);
    setError(null);
    listErpSyncRuns(token, page, pageSize)
      .then((res) => {
        setRuns(res.items);
        setTotal(res.total);
      })
      .catch((err) => setError(err.message || t('admin.erpSync.loadError')))
      .finally(() => setIsLoading(false));
  };

  useEffect(() => {
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, page]);

  useEffect(() => {
    if (!token || !activeRunId) return;

    pollRef.current = setInterval(() => {
      getErpSyncRun(token, activeRunId)
        .then((run) => {
          if (isTerminal(run.status)) {
            if (pollRef.current) clearInterval(pollRef.current);
            setActiveRunId(null);
          }
          refresh();
        })
        .catch(() => {
          if (pollRef.current) clearInterval(pollRef.current);
          setActiveRunId(null);
        });
    }, 2000);

    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, activeRunId]);

  const handleTrigger = async () => {
    if (!token) return;
    setIsTriggering(true);
    setTriggerError(null);
    try {
      const run = await triggerErpSync(token);
      setActiveRunId(run.id);
      refresh();
    } catch (err: any) {
      setTriggerError(err.message || t('admin.erpSync.triggerError'));
    } finally {
      setIsTriggering(false);
    }
  };

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Link to="/" className="text-sm text-gray-500 hover:text-gray-700">
            <span className="inline-block rtl:rotate-180">&larr;</span> {t('admin.backToHome')}
          </Link>
          <h1 className="mt-2 text-2xl font-bold text-gray-900">{t('admin.erpSync.title')}</h1>
          <p className="mt-1 text-gray-500">{t('admin.erpSync.subtitle')}</p>
        </div>
        <button
          type="button"
          onClick={handleTrigger}
          disabled={isTriggering || !!activeRunId}
          className="self-start rounded-md bg-blue-600 px-4 py-2 font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
        >
          {activeRunId ? t('admin.erpSync.running') : t('admin.erpSync.triggerButton')}
        </button>
      </div>

      {triggerError && <div className="mb-6 rounded-lg bg-red-50 p-4 text-red-700">{triggerError}</div>}
      {error && <div className="mb-6 rounded-lg bg-red-50 p-4 text-red-700">{error}</div>}

      {!isLoading && runs.length === 0 ? (
        <p className="text-sm text-gray-500">{t('admin.erpSync.empty')}</p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white shadow-sm">
          <table className="w-full border-collapse text-start text-sm">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50">
                <th className="px-4 py-3 font-semibold text-gray-600">{t('admin.erpSync.startedLabel')}</th>
                <th className="px-4 py-3 font-semibold text-gray-600">{t('admin.erpSync.finishedLabel')}</th>
                <th className="px-4 py-3 font-semibold text-gray-600">{t('admin.erpSync.statusLabel')}</th>
                <th className="px-4 py-3 font-semibold text-gray-600">{t('admin.erpSync.createdLabel')}</th>
                <th className="px-4 py-3 font-semibold text-gray-600">{t('admin.erpSync.updatedLabel')}</th>
                <th className="px-4 py-3 font-semibold text-gray-600">{t('admin.erpSync.skippedLabel')}</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {runs.map((run) => (
                <Fragment key={run.id}>
                  <tr className="border-b border-gray-100">
                    <td className="px-4 py-3 text-gray-600">{new Date(run.started_at).toLocaleString()}</td>
                    <td className="px-4 py-3 text-gray-600">
                      {run.finished_at ? new Date(run.finished_at).toLocaleString() : t('admin.erpSync.notFinished')}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                          run.status === 'running'
                            ? 'bg-yellow-100 text-yellow-700'
                            : run.status === 'failed' || run.status === 'error'
                              ? 'bg-red-100 text-red-700'
                              : 'bg-green-100 text-green-700'
                        }`}
                      >
                        {t(`admin.erpSync.statuses.${run.status}`, run.status)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-gray-600">{run.created_count}</td>
                    <td className="px-4 py-3 text-gray-600">{run.updated_count}</td>
                    <td className="px-4 py-3 text-gray-600">{run.skipped_count}</td>
                    <td className="px-4 py-3 text-end">
                      {run.errors && run.errors.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setExpandedId(expandedId === run.id ? null : run.id)}
                          className="text-sm font-semibold text-blue-600 hover:text-blue-700"
                        >
                          {expandedId === run.id ? t('admin.erpSync.hideErrors') : t('admin.erpSync.viewErrors')}
                        </button>
                      )}
                    </td>
                  </tr>
                  {expandedId === run.id && (
                    <tr className="border-b border-gray-100 bg-gray-50">
                      <td colSpan={7} className="px-4 py-3">
                        <pre className="overflow-x-auto whitespace-pre-wrap text-xs text-gray-700">
                          {JSON.stringify(run.errors, null, 2)}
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
        <span>{t('admin.erpSync.pageInfo', { page, totalPages })}</span>
        <div className="flex gap-2">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="rounded-md border border-gray-300 px-3 py-1.5 font-semibold text-gray-700 hover:bg-gray-100 disabled:opacity-50"
          >
            {t('admin.erpSync.prevPage')}
          </button>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="rounded-md border border-gray-300 px-3 py-1.5 font-semibold text-gray-700 hover:bg-gray-100 disabled:opacity-50"
          >
            {t('admin.erpSync.nextPage')}
          </button>
        </div>
      </div>
    </div>
  );
}

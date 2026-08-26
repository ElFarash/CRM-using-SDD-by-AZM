import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import {
  createWebhook,
  listWebhookDeliveries,
  listWebhooks,
  updateWebhook,
  WEBHOOK_EVENT_TYPES,
  type WebhookDeliveryOut,
  type WebhookEventType,
  type WebhookRegistrationOut,
} from './api';

export function WebhookListPage() {
  const { t } = useTranslation();
  const { token } = useAuth();

  const [webhooks, setWebhooks] = useState<WebhookRegistrationOut[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [targetUrl, setTargetUrl] = useState('');
  const [selectedEvents, setSelectedEvents] = useState<Set<WebhookEventType>>(new Set());
  const [isCreating, setIsCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  const [togglingId, setTogglingId] = useState<string | null>(null);

  const [deliveriesWebhookId, setDeliveriesWebhookId] = useState<string | null>(null);
  const [deliveries, setDeliveries] = useState<WebhookDeliveryOut[]>([]);
  const [deliveriesTotal, setDeliveriesTotal] = useState(0);
  const [deliveriesPage, setDeliveriesPage] = useState(1);
  const [deliveriesLoading, setDeliveriesLoading] = useState(false);
  const [deliveriesError, setDeliveriesError] = useState<string | null>(null);

  const pageSize = 20;

  const refresh = () => {
    if (!token) return;
    setIsLoading(true);
    setError(null);
    listWebhooks(token)
      .then((res) => setWebhooks(res.items))
      .catch((err) => setError(err.message || t('admin.webhooks.loadError')))
      .finally(() => setIsLoading(false));
  };

  useEffect(() => {
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const toggleEvent = (eventType: WebhookEventType) => {
    setSelectedEvents((prev) => {
      const next = new Set(prev);
      if (next.has(eventType)) next.delete(eventType);
      else next.add(eventType);
      return next;
    });
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !targetUrl.trim() || selectedEvents.size === 0) return;
    setIsCreating(true);
    setCreateError(null);
    try {
      await createWebhook(token, targetUrl.trim(), Array.from(selectedEvents));
      setTargetUrl('');
      setSelectedEvents(new Set());
      refresh();
    } catch (err: any) {
      setCreateError(err.message || t('admin.webhooks.createError'));
    } finally {
      setIsCreating(false);
    }
  };

  const handleToggleActive = async (webhook: WebhookRegistrationOut) => {
    if (!token) return;
    setTogglingId(webhook.id);
    try {
      await updateWebhook(token, webhook.id, { is_active: !webhook.is_active });
      refresh();
    } catch (err: any) {
      setError(err.message || t('admin.webhooks.updateError'));
    } finally {
      setTogglingId(null);
    }
  };

  const openDeliveries = (webhookId: string) => {
    setDeliveriesWebhookId(webhookId);
    setDeliveriesPage(1);
  };

  useEffect(() => {
    if (!token || !deliveriesWebhookId) return;
    setDeliveriesLoading(true);
    setDeliveriesError(null);
    listWebhookDeliveries(token, deliveriesWebhookId, deliveriesPage, pageSize)
      .then((res) => {
        setDeliveries(res.items);
        setDeliveriesTotal(res.total);
      })
      .catch((err) => setDeliveriesError(err.message || t('admin.webhooks.deliveriesLoadError')))
      .finally(() => setDeliveriesLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, deliveriesWebhookId, deliveriesPage]);

  const deliveriesTotalPages = Math.max(1, Math.ceil(deliveriesTotal / pageSize));

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <div className="mb-6">
        <Link to="/" className="text-sm text-gray-500 hover:text-gray-700">
          <span className="inline-block rtl:rotate-180">&larr;</span> {t('admin.backToHome')}
        </Link>
        <h1 className="mt-2 text-2xl font-bold text-gray-900">{t('admin.webhooks.title')}</h1>
        <p className="mt-1 text-gray-500">{t('admin.webhooks.subtitle')}</p>
      </div>

      <form onSubmit={handleCreate} className="mb-6 rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
        <div className="mb-3">
          <label className="mb-1 block text-xs font-semibold text-gray-600">{t('admin.webhooks.urlLabel')}</label>
          <input
            type="url"
            value={targetUrl}
            onChange={(e) => setTargetUrl(e.target.value)}
            placeholder={t('admin.webhooks.urlPlaceholder')}
            className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
          />
        </div>
        <div className="mb-3">
          <label className="mb-2 block text-xs font-semibold text-gray-600">{t('admin.webhooks.eventTypesLabel')}</label>
          <div className="flex flex-wrap gap-4">
            {WEBHOOK_EVENT_TYPES.map((eventType) => (
              <label key={eventType} className="flex items-center gap-2 text-sm text-gray-700">
                <input
                  type="checkbox"
                  checked={selectedEvents.has(eventType)}
                  onChange={() => toggleEvent(eventType)}
                  className="h-4 w-4 rounded border-gray-300"
                />
                {t(`admin.webhooks.eventTypes.${eventType}`, eventType)}
              </label>
            ))}
          </div>
        </div>
        <button
          type="submit"
          disabled={isCreating || !targetUrl.trim() || selectedEvents.size === 0}
          className="rounded-md bg-blue-600 px-4 py-2 font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
        >
          {t('admin.webhooks.createButton')}
        </button>
      </form>

      {createError && <div className="mb-6 rounded-lg bg-red-50 p-4 text-red-700">{createError}</div>}
      {error && <div className="mb-6 rounded-lg bg-red-50 p-4 text-red-700">{error}</div>}

      {!isLoading && webhooks.length === 0 ? (
        <p className="text-sm text-gray-500">{t('admin.webhooks.empty')}</p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white shadow-sm">
          <table className="w-full border-collapse text-start text-sm">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50">
                <th className="px-4 py-3 font-semibold text-gray-600">{t('admin.webhooks.urlLabel')}</th>
                <th className="px-4 py-3 font-semibold text-gray-600">{t('admin.webhooks.eventTypesLabel')}</th>
                <th className="px-4 py-3 font-semibold text-gray-600">{t('admin.webhooks.statusLabel')}</th>
                <th className="px-4 py-3" />
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {webhooks.map((webhook) => (
                <tr key={webhook.id} className="border-b border-gray-100">
                  <td className="max-w-xs truncate px-4 py-3 font-medium text-gray-900" title={webhook.target_url}>
                    {webhook.target_url}
                  </td>
                  <td className="px-4 py-3 text-gray-600">
                    {webhook.event_types.map((et) => t(`admin.webhooks.eventTypes.${et}`, et)).join(', ')}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                        webhook.is_active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'
                      }`}
                    >
                      {webhook.is_active ? t('admin.active') : t('admin.inactive')}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-end">
                    <button
                      type="button"
                      disabled={togglingId === webhook.id}
                      onClick={() => handleToggleActive(webhook)}
                      className="text-sm font-semibold text-blue-600 hover:text-blue-700 disabled:opacity-50"
                    >
                      {webhook.is_active ? t('admin.webhooks.disableButton') : t('admin.webhooks.enableButton')}
                    </button>
                  </td>
                  <td className="px-4 py-3 text-end">
                    <button
                      type="button"
                      onClick={() => openDeliveries(webhook.id)}
                      className="text-sm font-semibold text-gray-600 hover:text-gray-900"
                    >
                      {t('admin.webhooks.viewDeliveries')}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {deliveriesWebhookId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="max-h-[80vh] w-full max-w-3xl overflow-y-auto rounded-xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-bold text-gray-900">{t('admin.webhooks.deliveriesTitle')}</h2>
              <button
                type="button"
                onClick={() => setDeliveriesWebhookId(null)}
                className="text-sm font-semibold text-gray-500 hover:text-gray-700"
              >
                {t('admin.webhooks.closeButton')}
              </button>
            </div>

            {deliveriesError && <div className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{deliveriesError}</div>}

            {!deliveriesLoading && deliveries.length === 0 ? (
              <p className="text-sm text-gray-500">{t('admin.webhooks.deliveriesEmpty')}</p>
            ) : (
              <div className="overflow-x-auto rounded-lg border border-gray-200">
                <table className="w-full border-collapse text-start text-sm">
                  <thead>
                    <tr className="border-b border-gray-200 bg-gray-50">
                      <th className="px-3 py-2 font-semibold text-gray-600">{t('admin.webhooks.eventTypeLabel')}</th>
                      <th className="px-3 py-2 font-semibold text-gray-600">{t('admin.webhooks.deliveryStatusLabel')}</th>
                      <th className="px-3 py-2 font-semibold text-gray-600">{t('admin.webhooks.attemptCountLabel')}</th>
                      <th className="px-3 py-2 font-semibold text-gray-600">{t('admin.webhooks.lastAttemptedLabel')}</th>
                      <th className="px-3 py-2 font-semibold text-gray-600">{t('admin.webhooks.responseStatusLabel')}</th>
                      <th className="px-3 py-2 font-semibold text-gray-600">{t('admin.webhooks.lastErrorLabel')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {deliveries.map((d) => (
                      <tr key={d.id} className="border-b border-gray-100">
                        <td className="px-3 py-2 text-gray-900">{t(`admin.webhooks.eventTypes.${d.event_type}`, d.event_type)}</td>
                        <td className="px-3 py-2 text-gray-600">{t(`admin.webhooks.deliveryStatuses.${d.status}`, d.status)}</td>
                        <td className="px-3 py-2 text-gray-600">{d.attempt_count}</td>
                        <td className="px-3 py-2 text-gray-600">
                          {d.last_attempted_at ? new Date(d.last_attempted_at).toLocaleString() : t('admin.webhooks.notAttempted')}
                        </td>
                        <td className="px-3 py-2 text-gray-600">{d.last_response_status ?? t('admin.webhooks.none')}</td>
                        <td className="max-w-xs truncate px-3 py-2 text-gray-600" title={d.last_error || ''}>
                          {d.last_error || t('admin.webhooks.none')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-sm text-gray-600">
              <span>{t('admin.webhooks.pageInfo', { page: deliveriesPage, totalPages: deliveriesTotalPages })}</span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={deliveriesPage <= 1}
                  onClick={() => setDeliveriesPage((p) => Math.max(1, p - 1))}
                  className="rounded-md border border-gray-300 px-3 py-1.5 font-semibold text-gray-700 hover:bg-gray-100 disabled:opacity-50"
                >
                  {t('admin.webhooks.prevPage')}
                </button>
                <button
                  type="button"
                  disabled={deliveriesPage >= deliveriesTotalPages}
                  onClick={() => setDeliveriesPage((p) => Math.min(deliveriesTotalPages, p + 1))}
                  className="rounded-md border border-gray-300 px-3 py-1.5 font-semibold text-gray-700 hover:bg-gray-100 disabled:opacity-50"
                >
                  {t('admin.webhooks.nextPage')}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

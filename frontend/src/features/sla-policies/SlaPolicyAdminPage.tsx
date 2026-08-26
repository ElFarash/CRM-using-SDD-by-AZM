import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { listTicketCategories, listTicketPriorities, type TicketCategory, type TicketPriority } from '../tickets/api';
import { createSlaPolicy, listSlaPolicies, setSlaPolicyActive, type SlaPolicy } from './api';

export function SlaPolicyAdminPage() {
  const { t } = useTranslation();
  const { token, hasPermission } = useAuth();
  const canManage = hasPermission('config:manage');

  const [policies, setPolicies] = useState<SlaPolicy[]>([]);
  const [priorities, setPriorities] = useState<TicketPriority[]>([]);
  const [categories, setCategories] = useState<TicketCategory[]>([]);
  const [priorityId, setPriorityId] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [responseMinutes, setResponseMinutes] = useState('');
  const [resolutionMinutes, setResolutionMinutes] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = () => {
    if (!token) return;
    setIsLoading(true);
    listSlaPolicies(token, true)
      .then((res) => setPolicies(res.items))
      .catch((err) => setError(err.message || t('slaPolicies.loadError')))
      .finally(() => setIsLoading(false));
  };

  const handleToggleActive = async (policy: SlaPolicy) => {
    if (!token) return;
    setError(null);
    try {
      await setSlaPolicyActive(token, policy.id, !policy.is_active);
      refresh();
    } catch (err: any) {
      setError(err.message || t('slaPolicies.toggleError'));
    }
  };

  useEffect(() => {
    if (!token) return;
    refresh();
    listTicketPriorities(token).then((res) => setPriorities(res.items)).catch(() => undefined);
    listTicketCategories(token).then((res) => setCategories(res.items)).catch(() => undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !priorityId || !responseMinutes || !resolutionMinutes) return;
    setError(null);
    try {
      await createSlaPolicy(token, {
        priority_id: priorityId,
        category_id: categoryId || null,
        response_minutes: Number(responseMinutes),
        resolution_minutes: Number(resolutionMinutes),
      });
      setPriorityId('');
      setCategoryId('');
      setResponseMinutes('');
      setResolutionMinutes('');
      refresh();
    } catch (err: any) {
      setError(err.message || t('slaPolicies.addError'));
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <div className="mb-6">
        <Link to="/tickets" className="text-sm text-gray-500 hover:text-gray-700">
          <span className="inline-block rtl:rotate-180">&larr;</span> {t('slaPolicies.backToTickets')}
        </Link>
        <h1 className="mt-2 text-2xl font-bold text-gray-900">{t('slaPolicies.title')}</h1>
        <p className="mt-1 text-gray-500">{t('slaPolicies.subtitle')}</p>
      </div>

      {!canManage && <p className="mb-4 text-sm text-gray-500">{t('admin.readOnlyNotice')}</p>}
      {error && <div className="mb-6 rounded-lg bg-red-50 p-4 text-red-700">{error}</div>}

      {canManage && (
      <form onSubmit={handleAdd} className="mb-6 rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <div className="mb-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-semibold text-gray-700">{t('slaPolicies.priorityLabel')}</label>
            <select
              value={priorityId}
              onChange={(e) => setPriorityId(e.target.value)}
              className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm"
            >
              <option value="">{t('tickets.none')}</option>
              {priorities.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-sm font-semibold text-gray-700">{t('slaPolicies.categoryLabel')}</label>
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm"
            >
              <option value="">{t('slaPolicies.categoryAny')}</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="mb-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-semibold text-gray-700">{t('slaPolicies.responseLabel')}</label>
            <input
              type="number"
              min={1}
              value={responseMinutes}
              onChange={(e) => setResponseMinutes(e.target.value)}
              className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-semibold text-gray-700">{t('slaPolicies.resolutionLabel')}</label>
            <input
              type="number"
              min={1}
              value={resolutionMinutes}
              onChange={(e) => setResolutionMinutes(e.target.value)}
              className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
            />
          </div>
        </div>
        <button
          type="submit"
          className="rounded-md bg-blue-600 px-4 py-2 font-semibold text-white hover:bg-blue-700"
        >
          {t('slaPolicies.addButton')}
        </button>
      </form>
      )}

      {!isLoading && policies.length === 0 ? (
        <p className="text-sm text-gray-500">{t('slaPolicies.empty')}</p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white shadow-sm">
          <table className="w-full border-collapse text-start text-sm">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50">
                <th className="px-4 py-3 font-semibold text-gray-600">{t('slaPolicies.priorityLabel')}</th>
                <th className="px-4 py-3 font-semibold text-gray-600">{t('slaPolicies.categoryLabel')}</th>
                <th className="px-4 py-3 font-semibold text-gray-600">{t('slaPolicies.responseLabel')}</th>
                <th className="px-4 py-3 font-semibold text-gray-600">{t('slaPolicies.resolutionLabel')}</th>
                <th className="px-4 py-3 font-semibold text-gray-600">{t('slaPolicies.statusLabel')}</th>
                {canManage && <th className="px-4 py-3" />}
              </tr>
            </thead>
            <tbody>
              {policies.map((policy) => (
                <tr key={policy.id} className="border-b border-gray-100">
                  <td className={`px-4 py-3 ${policy.is_active ? 'text-gray-900' : 'text-gray-400 line-through'}`}>{policy.priority.name}</td>
                  <td className="px-4 py-3 text-gray-600">{policy.category?.name || t('slaPolicies.categoryAny')}</td>
                  <td className="px-4 py-3 text-gray-600">{policy.response_minutes}</td>
                  <td className="px-4 py-3 text-gray-600">{policy.resolution_minutes}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                        policy.is_active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'
                      }`}
                    >
                      {policy.is_active ? t('slaPolicies.active') : t('slaPolicies.inactive')}
                    </span>
                  </td>
                  {canManage && (
                    <td className="px-4 py-3 text-end">
                      <button
                        type="button"
                        onClick={() => handleToggleActive(policy)}
                        className="text-sm font-semibold text-blue-600 hover:text-blue-700"
                      >
                        {policy.is_active ? t('slaPolicies.deactivate') : t('slaPolicies.activate')}
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

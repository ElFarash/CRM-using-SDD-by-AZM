import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import {
  createTicketCategory,
  createTicketPriority,
  deleteTicketCategory,
  deleteTicketPriority,
  listTicketCategories,
  listTicketPriorities,
  setTicketCategoryActive,
  setTicketPriorityActive,
  type TicketCategory,
  type TicketPriority,
} from './api';

export function TicketLookupAdminPage() {
  const { t } = useTranslation();
  const { token, hasPermission } = useAuth();
  const canManage = hasPermission('config:manage');

  const [categories, setCategories] = useState<TicketCategory[]>([]);
  const [priorities, setPriorities] = useState<TicketPriority[]>([]);
  const [categoryName, setCategoryName] = useState('');
  const [categoryCode, setCategoryCode] = useState('');
  const [priorityName, setPriorityName] = useState('');
  const [priorityCode, setPriorityCode] = useState('');
  const [priorityOrder, setPriorityOrder] = useState('');
  const [error, setError] = useState<string | null>(null);

  const refresh = () => {
    if (!token) return;
    listTicketCategories(token, true).then((res) => setCategories(res.items)).catch(() => undefined);
    listTicketPriorities(token, true).then((res) => setPriorities(res.items)).catch(() => undefined);
  };

  useEffect(refresh, [token]);

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !categoryName.trim() || !categoryCode.trim()) return;
    setError(null);
    try {
      await createTicketCategory(token, categoryName.trim(), categoryCode.trim());
      setCategoryName('');
      setCategoryCode('');
      refresh();
    } catch (err: any) {
      setError(err.message || t('tickets.lookups.addError'));
    }
  };

  const handleDeleteCategory = async (id: string) => {
    if (!token) return;
    setError(null);
    try {
      await deleteTicketCategory(token, id);
      refresh();
    } catch (err: any) {
      setError(err.message || t('tickets.lookups.deleteError'));
    }
  };

  const handleToggleCategoryActive = async (category: TicketCategory) => {
    if (!token) return;
    setError(null);
    try {
      await setTicketCategoryActive(token, category.id, !category.is_active);
      refresh();
    } catch (err: any) {
      setError(err.message || t('tickets.lookups.toggleError'));
    }
  };

  const handleAddPriority = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !priorityName.trim() || !priorityCode.trim() || !priorityOrder) return;
    setError(null);
    try {
      await createTicketPriority(token, priorityName.trim(), priorityCode.trim(), Number(priorityOrder));
      setPriorityName('');
      setPriorityCode('');
      setPriorityOrder('');
      refresh();
    } catch (err: any) {
      setError(err.message || t('tickets.lookups.addError'));
    }
  };

  const handleDeletePriority = async (id: string) => {
    if (!token) return;
    setError(null);
    try {
      await deleteTicketPriority(token, id);
      refresh();
    } catch (err: any) {
      setError(err.message || t('tickets.lookups.deleteError'));
    }
  };

  const handleTogglePriorityActive = async (priority: TicketPriority) => {
    if (!token) return;
    setError(null);
    try {
      await setTicketPriorityActive(token, priority.id, !priority.is_active);
      refresh();
    } catch (err: any) {
      setError(err.message || t('tickets.lookups.toggleError'));
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <div className="mb-6">
        <Link to="/tickets" className="text-sm text-gray-500 hover:text-gray-700">
          <span className="inline-block rtl:rotate-180">&larr;</span> {t('tickets.backToList')}
        </Link>
        <h1 className="mt-2 text-2xl font-bold text-gray-900">{t('tickets.lookups.title')}</h1>
        {!canManage && <p className="mt-1 text-sm text-gray-500">{t('admin.readOnlyNotice')}</p>}
      </div>

      {error && <div className="mb-6 rounded-lg bg-red-50 p-4 text-red-700">{error}</div>}

      <div className="mb-6 rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <h2 className="mb-4 text-lg font-bold text-gray-900">{t('tickets.lookups.categoriesTitle')}</h2>
        {canManage && (
          <form onSubmit={handleAddCategory} className="mb-4 flex flex-wrap gap-3">
            <input
              type="text"
              value={categoryName}
              onChange={(e) => setCategoryName(e.target.value)}
              placeholder={t('tickets.lookups.namePlaceholder')}
              className="min-w-0 flex-1 rounded-md border border-gray-300 px-3 py-2 text-sm"
            />
            <input
              type="text"
              value={categoryCode}
              onChange={(e) => setCategoryCode(e.target.value)}
              placeholder={t('tickets.lookups.codePlaceholder')}
              className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm sm:w-32"
            />
            <button
              type="submit"
              className="rounded-md bg-blue-600 px-4 py-2 font-semibold text-white hover:bg-blue-700"
            >
              {t('tickets.lookups.addButton')}
            </button>
          </form>
        )}
        {categories.length === 0 ? (
          <p className="text-sm text-gray-500">{t('tickets.lookups.empty')}</p>
        ) : (
          <ul className="divide-y divide-gray-200 rounded border border-gray-200">
            {categories.map((c) => (
              <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5">
                <span className={`text-sm ${c.is_active ? 'text-gray-800' : 'text-gray-400 line-through'}`}>
                  {c.name} <span className="text-gray-400">({c.code})</span>
                </span>
                {canManage && (
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => handleToggleCategoryActive(c)}
                      className="text-sm font-semibold text-blue-600 hover:text-blue-700"
                    >
                      {c.is_active ? t('admin.deactivate') : t('admin.activate')}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteCategory(c.id)}
                      className="text-sm font-semibold text-red-600 hover:text-red-700"
                    >
                      {t('tickets.lookups.deleteButton')}
                    </button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <h2 className="mb-4 text-lg font-bold text-gray-900">{t('tickets.lookups.prioritiesTitle')}</h2>
        {canManage && (
          <form onSubmit={handleAddPriority} className="mb-4 flex flex-wrap gap-3">
            <input
              type="text"
              value={priorityName}
              onChange={(e) => setPriorityName(e.target.value)}
              placeholder={t('tickets.lookups.namePlaceholder')}
              className="min-w-0 flex-1 rounded-md border border-gray-300 px-3 py-2 text-sm"
            />
            <input
              type="text"
              value={priorityCode}
              onChange={(e) => setPriorityCode(e.target.value)}
              placeholder={t('tickets.lookups.codePlaceholder')}
              className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm sm:w-24"
            />
            <input
              type="number"
              value={priorityOrder}
              onChange={(e) => setPriorityOrder(e.target.value)}
              placeholder={t('tickets.lookups.sortOrderPlaceholder')}
              className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm sm:w-24"
            />
            <button
              type="submit"
              className="rounded-md bg-blue-600 px-4 py-2 font-semibold text-white hover:bg-blue-700"
            >
              {t('tickets.lookups.addButton')}
            </button>
          </form>
        )}
        {priorities.length === 0 ? (
          <p className="text-sm text-gray-500">{t('tickets.lookups.empty')}</p>
        ) : (
          <ul className="divide-y divide-gray-200 rounded border border-gray-200">
            {priorities.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5">
                <span className={`text-sm ${p.is_active ? 'text-gray-800' : 'text-gray-400 line-through'}`}>
                  {p.name} <span className="text-gray-400">({p.code}, #{p.sort_order})</span>
                </span>
                {canManage && (
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => handleTogglePriorityActive(p)}
                      className="text-sm font-semibold text-blue-600 hover:text-blue-700"
                    >
                      {p.is_active ? t('admin.deactivate') : t('admin.activate')}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeletePriority(p.id)}
                      className="text-sm font-semibold text-red-600 hover:text-red-700"
                    >
                      {t('tickets.lookups.deleteButton')}
                    </button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

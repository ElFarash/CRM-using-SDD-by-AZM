import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { createQuickReply, deleteQuickReply, listQuickReplies, setQuickReplyActive, type QuickReply } from './api';

export function QuickReplyAdminPage() {
  const { t } = useTranslation();
  const { token, hasPermission } = useAuth();
  const canManage = hasPermission('config:manage');

  const [quickReplies, setQuickReplies] = useState<QuickReply[]>([]);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = () => {
    if (!token) return;
    setIsLoading(true);
    listQuickReplies(token, true)
      .then((res) => setQuickReplies(res.items))
      .catch((err) => setError(err.message || t('quickReplies.loadError')))
      .finally(() => setIsLoading(false));
  };

  const handleToggleActive = async (qr: QuickReply) => {
    if (!token) return;
    setError(null);
    try {
      await setQuickReplyActive(token, qr.id, !qr.is_active);
      refresh();
    } catch (err: any) {
      setError(err.message || t('quickReplies.toggleError'));
    }
  };

  useEffect(refresh, [token]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !title.trim() || !body.trim()) return;
    setError(null);
    try {
      await createQuickReply(token, title.trim(), body.trim());
      setTitle('');
      setBody('');
      refresh();
    } catch (err: any) {
      setError(err.message || t('quickReplies.addError'));
    }
  };

  const handleDelete = async (id: string) => {
    if (!token) return;
    setError(null);
    try {
      await deleteQuickReply(token, id);
      refresh();
    } catch (err: any) {
      setError(err.message || t('quickReplies.deleteError'));
    }
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <div className="mb-6">
        <Link to="/tickets" className="text-sm text-gray-500 hover:text-gray-700">
          <span className="inline-block rtl:rotate-180">&larr;</span> {t('quickReplies.backToTickets')}
        </Link>
        <h1 className="mt-2 text-2xl font-bold text-gray-900">{t('quickReplies.title')}</h1>
        <p className="mt-1 text-gray-500">{t('quickReplies.subtitle')}</p>
      </div>

      {error && <div className="mb-6 rounded-lg bg-red-50 p-4 text-red-700">{error}</div>}

      <form onSubmit={handleAdd} className="mb-6 rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={t('quickReplies.titlePlaceholder')}
          className="mb-3 w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
        />
        <textarea
          rows={3}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder={t('quickReplies.bodyPlaceholder')}
          className="mb-3 w-full resize-y rounded-md border border-gray-300 p-2.5 font-sans text-sm"
        />
        <button
          type="submit"
          className="rounded-md bg-blue-600 px-4 py-2 font-semibold text-white hover:bg-blue-700"
        >
          {t('quickReplies.addButton')}
        </button>
      </form>

      {!isLoading && quickReplies.length === 0 ? (
        <p className="text-sm text-gray-500">{t('quickReplies.empty')}</p>
      ) : (
        <div className="flex flex-col gap-3">
          {quickReplies.map((qr) => (
            <div key={qr.id} className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
              <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
                <h3 className={`break-words font-semibold ${qr.is_active ? 'text-gray-900' : 'text-gray-400 line-through'}`}>{qr.title}</h3>
                <div className="flex flex-wrap items-center gap-3">
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                      qr.is_active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'
                    }`}
                  >
                    {qr.is_active ? t('admin.active') : t('admin.inactive')}
                  </span>
                  {canManage && (
                    <button
                      type="button"
                      onClick={() => handleToggleActive(qr)}
                      className="text-sm font-semibold text-blue-600 hover:text-blue-700"
                    >
                      {qr.is_active ? t('admin.deactivate') : t('admin.activate')}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleDelete(qr.id)}
                    className="text-sm font-semibold text-red-600 hover:text-red-700"
                  >
                    {t('quickReplies.deleteButton')}
                  </button>
                </div>
              </div>
              <p className="whitespace-pre-wrap text-sm text-gray-600">{qr.body}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

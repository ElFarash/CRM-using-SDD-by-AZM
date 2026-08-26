import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { createApiKey, listApiKeys, revokeApiKey, type ApiKeyOut } from './api';

export function ApiKeyListPage() {
  const { t } = useTranslation();
  const { token } = useAuth();

  const [keys, setKeys] = useState<ApiKeyOut[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [newName, setNewName] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [revealedToken, setRevealedToken] = useState<string | null>(null);
  const [copySuccess, setCopySuccess] = useState(false);

  const [revokeTargetId, setRevokeTargetId] = useState<string | null>(null);
  const [isRevoking, setIsRevoking] = useState(false);

  const refresh = () => {
    if (!token) return;
    setIsLoading(true);
    setError(null);
    listApiKeys(token)
      .then((res) => setKeys(res.items))
      .catch((err) => setError(err.message || t('admin.apiKeys.loadError')))
      .finally(() => setIsLoading(false));
  };

  useEffect(() => {
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !newName.trim()) return;
    setIsCreating(true);
    setCreateError(null);
    try {
      const created = await createApiKey(token, newName.trim());
      setRevealedToken(created.token);
      setNewName('');
      refresh();
    } catch (err: any) {
      setCreateError(err.message || t('admin.apiKeys.createError'));
    } finally {
      setIsCreating(false);
    }
  };

  const handleCopy = async () => {
    if (!revealedToken) return;
    try {
      await navigator.clipboard.writeText(revealedToken);
      setCopySuccess(true);
      setTimeout(() => setCopySuccess(false), 2000);
    } catch {
      // clipboard API unavailable; user can still select/copy manually
    }
  };

  const handleRevoke = async () => {
    if (!token || !revokeTargetId) return;
    setIsRevoking(true);
    try {
      await revokeApiKey(token, revokeTargetId);
      setRevokeTargetId(null);
      refresh();
    } catch (err: any) {
      setError(err.message || t('admin.apiKeys.revokeError'));
    } finally {
      setIsRevoking(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <div className="mb-6">
        <Link to="/" className="text-sm text-gray-500 hover:text-gray-700">
          <span className="inline-block rtl:rotate-180">&larr;</span> {t('admin.backToHome')}
        </Link>
        <h1 className="mt-2 text-2xl font-bold text-gray-900">{t('admin.apiKeys.title')}</h1>
        <p className="mt-1 text-gray-500">{t('admin.apiKeys.subtitle')}</p>
      </div>

      <form onSubmit={handleCreate} className="mb-6 flex items-end gap-3 rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
        <div className="flex-1">
          <label className="mb-1 block text-xs font-semibold text-gray-600">{t('admin.apiKeys.nameLabel')}</label>
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder={t('admin.apiKeys.namePlaceholder')}
            className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
          />
        </div>
        <button
          type="submit"
          disabled={isCreating || !newName.trim()}
          className="rounded-md bg-blue-600 px-4 py-2 font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
        >
          {t('admin.apiKeys.createButton')}
        </button>
      </form>

      {createError && <div className="mb-6 rounded-lg bg-red-50 p-4 text-red-700">{createError}</div>}
      {error && <div className="mb-6 rounded-lg bg-red-50 p-4 text-red-700">{error}</div>}

      {!isLoading && keys.length === 0 ? (
        <p className="text-sm text-gray-500">{t('admin.apiKeys.empty')}</p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white shadow-sm">
          <table className="w-full border-collapse text-start text-sm">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50">
                <th className="px-4 py-3 font-semibold text-gray-600">{t('admin.apiKeys.nameLabel')}</th>
                <th className="px-4 py-3 font-semibold text-gray-600">{t('admin.apiKeys.prefixLabel')}</th>
                <th className="px-4 py-3 font-semibold text-gray-600">{t('admin.apiKeys.statusLabel')}</th>
                <th className="px-4 py-3 font-semibold text-gray-600">{t('admin.apiKeys.lastUsedLabel')}</th>
                <th className="px-4 py-3 font-semibold text-gray-600">{t('admin.apiKeys.createdLabel')}</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {keys.map((key) => (
                <tr key={key.id} className="border-b border-gray-100">
                  <td className="px-4 py-3 font-medium text-gray-900">{key.name}</td>
                  <td className="px-4 py-3 font-mono text-gray-600">{key.key_prefix}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                        key.is_active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'
                      }`}
                    >
                      {key.is_active ? t('admin.active') : t('admin.inactive')}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-gray-600">
                    {key.last_used_at ? new Date(key.last_used_at).toLocaleString() : t('admin.apiKeys.neverUsed')}
                  </td>
                  <td className="px-4 py-3 text-gray-600">{new Date(key.created_at).toLocaleString()}</td>
                  <td className="px-4 py-3 text-end">
                    {key.is_active && (
                      <button
                        type="button"
                        onClick={() => setRevokeTargetId(key.id)}
                        className="text-sm font-semibold text-red-600 hover:text-red-700"
                      >
                        {t('admin.apiKeys.revokeButton')}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {revealedToken && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl">
            <h2 className="mb-2 text-lg font-bold text-gray-900">{t('admin.apiKeys.revealTitle')}</h2>
            <p className="mb-4 text-sm font-semibold text-red-600">{t('admin.apiKeys.revealWarning')}</p>
            <div className="mb-4 flex items-center gap-2 rounded-md border border-gray-300 bg-gray-50 p-3">
              <code className="flex-1 overflow-x-auto whitespace-nowrap text-sm text-gray-900">{revealedToken}</code>
              <button
                type="button"
                onClick={handleCopy}
                className="shrink-0 rounded-md border border-gray-300 px-3 py-1.5 text-sm font-semibold text-gray-700 hover:bg-gray-100"
              >
                {copySuccess ? t('admin.apiKeys.copied') : t('admin.apiKeys.copyButton')}
              </button>
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setRevealedToken(null)}
                className="rounded-md bg-blue-600 px-4 py-2 font-semibold text-white hover:bg-blue-700"
              >
                {t('admin.apiKeys.closeButton')}
              </button>
            </div>
          </div>
        </div>
      )}

      {revokeTargetId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <h2 className="mb-2 text-lg font-bold text-gray-900">{t('admin.apiKeys.revokeConfirmTitle')}</h2>
            <p className="mb-4 text-sm text-gray-600">{t('admin.apiKeys.revokeConfirmMessage')}</p>
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setRevokeTargetId(null)}
                className="rounded-md border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-100"
              >
                {t('admin.apiKeys.cancelButton')}
              </button>
              <button
                type="button"
                disabled={isRevoking}
                onClick={handleRevoke}
                className="rounded-md bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50"
              >
                {t('admin.apiKeys.revokeButton')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

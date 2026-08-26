import { useEffect, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { listKbArticles, type PortalArticleSummary } from './api';
import { usePortalAuth } from './PortalAuthContext';

export function PortalKbListPage() {
  const { t } = useTranslation();
  const { token } = usePortalAuth();
  const [articles, setArticles] = useState<PortalArticleSummary[]>([]);
  const [query, setQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchArticles = async (q?: string) => {
    if (!token) return;
    setIsLoading(true);
    setError(null);
    try {
      const res = await listKbArticles(token, q);
      setArticles(res.items);
    } catch (err: any) {
      setError(err.message || t('portal.kb.loadError'));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchArticles();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    fetchArticles(query);
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <h1 className="mb-2 text-2xl font-extrabold text-gray-900">{t('portal.kb.title')}</h1>
      <p className="mb-6 text-sm text-gray-500">{t('portal.kb.subtitle')}</p>

      <form onSubmit={handleSearch} className="mb-6 flex flex-wrap gap-2">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t('portal.kb.searchPlaceholder') || ''}
          className="min-w-[200px] flex-1 rounded-md border border-gray-300 px-3 py-2 text-sm"
        />
        <button
          type="submit"
          className="rounded-md bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
        >
          {t('portal.kb.searchButton')}
        </button>
      </form>

      {error && <div className="mb-4 rounded-md bg-red-50 p-3 text-sm text-red-700">{error}</div>}

      {isLoading ? (
        <div className="p-8 text-center text-sm text-gray-500">{t('portal.kb.loading')}</div>
      ) : articles.length === 0 ? (
        <div className="rounded-xl border border-gray-200 bg-white p-8 text-center text-sm text-gray-500">
          {query ? t('portal.kb.noResults') : t('portal.kb.noArticles')}
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {articles.map((article) => (
            <Link
              key={article.id}
              to={`/portal/kb/${article.id}`}
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-gray-200 bg-white px-4 py-3 shadow-sm hover:border-blue-300"
            >
              <span className="break-words font-medium text-gray-900">{article.title}</span>
              <span className="shrink-0 text-xs text-gray-500">{article.category.name}</span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

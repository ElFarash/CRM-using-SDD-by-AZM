import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { listArticleCategories, listArticles, type Article, type ArticleCategory } from './api';

export function ArticleListPage() {
  const { t } = useTranslation();
  const { token } = useAuth();
  const navigate = useNavigate();

  const [articles, setArticles] = useState<Article[]>([]);
  const [categories, setCategories] = useState<ArticleCategory[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [hasSearched, setHasSearched] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchArticles = async (q?: string, categoryId?: string) => {
    if (!token) return;
    setIsLoading(true);
    setError(null);
    try {
      const res = await listArticles(token, { q: q || undefined, category_id: categoryId || undefined });
      setArticles(res.items);
    } catch (err: any) {
      setError(err.message || t('knowledgeBase.loadError'));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (!token) return;
    listArticleCategories(token).then((res) => setCategories(res.items)).catch(() => undefined);
  }, [token]);

  useEffect(() => {
    fetchArticles(searchTerm, categoryFilter);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, categoryFilter]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setHasSearched(!!searchTerm.trim());
    fetchArticles(searchTerm, categoryFilter);
  };

  const isEmptyDueToSearch = hasSearched || !!searchTerm.trim();

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">{t('knowledgeBase.title')}</h1>
          <p className="mt-1 text-gray-500">{t('knowledgeBase.subtitle')}</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link
            to="/kb/categories"
            className="inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-5 py-2.5 font-semibold text-gray-900 hover:bg-gray-50"
          >
            {t('knowledgeBase.categories.title')}
          </Link>
          <Link
            to="/kb/new"
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 font-semibold text-white shadow hover:bg-blue-700"
          >
            + {t('knowledgeBase.createButton')}
          </Link>
        </div>
      </div>

      <form onSubmit={handleSearch} className="mb-6 flex flex-wrap gap-3">
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder={t('knowledgeBase.searchPlaceholder')}
          className="flex-1 rounded-lg border border-gray-300 px-4 py-2.5 text-sm outline-none"
        />
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="rounded-lg border border-gray-300 px-3 py-2.5 text-sm"
        >
          <option value="">{t('knowledgeBase.categoryAny')}</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <button
          type="submit"
          className="rounded-lg bg-gray-900 px-5 py-2.5 font-semibold text-white hover:bg-gray-800"
        >
          {t('knowledgeBase.searchButton')}
        </button>
      </form>

      {error && <div className="mb-4 rounded-lg bg-red-50 p-4 text-red-700">{error}</div>}

      {isLoading ? (
        <div className="p-12 text-center text-gray-500">{t('knowledgeBase.loading')}</div>
      ) : articles.length === 0 ? (
        <div className="rounded-xl border-2 border-dashed border-gray-200 bg-gray-50 p-16 text-center">
          <p className="text-lg font-semibold text-gray-600">
            {isEmptyDueToSearch ? t('knowledgeBase.noResults') : t('knowledgeBase.noArticles')}
          </p>
          <p className="mt-2 text-gray-400">
            {isEmptyDueToSearch ? t('knowledgeBase.noResultsHint') : t('knowledgeBase.noArticlesHint')}
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {articles.map((article) => (
            <div
              key={article.id}
              onClick={() => navigate(`/kb/${article.id}`)}
              className="cursor-pointer rounded-xl border border-gray-200 bg-white p-5 shadow-sm hover:bg-gray-50"
            >
              <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
                <h3 className="break-words font-semibold text-gray-900">{article.title}</h3>
                <span className="shrink-0 text-xs font-semibold uppercase text-gray-400">{article.category.name}</span>
              </div>
              <p className="line-clamp-2 text-sm text-gray-600">{article.body}</p>
              {article.tags.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {article.tags.map((tag) => (
                    <span key={tag} className="rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-600">
                      {tag}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

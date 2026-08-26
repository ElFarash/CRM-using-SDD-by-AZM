import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { createArticleCategory, listArticleCategories, type ArticleCategory } from './api';

export function ArticleCategoryAdminPage() {
  const { t } = useTranslation();
  const { token } = useAuth();

  const [categories, setCategories] = useState<ArticleCategory[]>([]);
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = () => {
    if (!token) return;
    setIsLoading(true);
    listArticleCategories(token)
      .then((res) => setCategories(res.items))
      .catch((err) => setError(err.message || t('knowledgeBase.categories.loadError')))
      .finally(() => setIsLoading(false));
  };

  useEffect(refresh, [token]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !name.trim() || !code.trim()) return;
    setError(null);
    try {
      await createArticleCategory(token, name.trim(), code.trim());
      setName('');
      setCode('');
      refresh();
    } catch (err: any) {
      setError(err.message || t('knowledgeBase.categories.addError'));
    }
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <div className="mb-6">
        <Link to="/kb" className="text-sm text-gray-500 hover:text-gray-700">
          <span className="inline-block rtl:rotate-180">&larr;</span> {t('knowledgeBase.backToList')}
        </Link>
        <h1 className="mt-2 text-2xl font-bold text-gray-900">{t('knowledgeBase.categories.title')}</h1>
      </div>

      {error && <div className="mb-6 rounded-lg bg-red-50 p-4 text-red-700">{error}</div>}

      <form onSubmit={handleAdd} className="mb-6 flex flex-wrap gap-3 rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={t('knowledgeBase.categories.namePlaceholder')}
          className="min-w-0 flex-1 rounded-md border border-gray-300 px-3 py-2 text-sm"
        />
        <input
          type="text"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder={t('knowledgeBase.categories.codePlaceholder')}
          className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm sm:w-32"
        />
        <button
          type="submit"
          className="rounded-md bg-blue-600 px-4 py-2 font-semibold text-white hover:bg-blue-700"
        >
          {t('knowledgeBase.categories.addButton')}
        </button>
      </form>

      {!isLoading && categories.length === 0 ? (
        <p className="text-sm text-gray-500">{t('knowledgeBase.categories.empty')}</p>
      ) : (
        <ul className="divide-y divide-gray-200 rounded-xl border border-gray-200 bg-white shadow-sm">
          {categories.map((c) => (
            <li key={c.id} className="px-4 py-3 text-sm text-gray-800">
              {c.name} <span className="text-gray-400">({c.code})</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

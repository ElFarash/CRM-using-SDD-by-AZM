import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router-dom';
import { getKbArticle, type PortalArticle } from './api';
import { usePortalAuth } from './PortalAuthContext';

export function PortalKbArticlePage() {
  const { id } = useParams<{ id: string }>();
  const { t } = useTranslation();
  const { token } = usePortalAuth();
  const [article, setArticle] = useState<PortalArticle | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token || !id) return;
    setIsLoading(true);
    getKbArticle(token, id)
      .then(setArticle)
      .catch((err) => setError(err.message || t('portal.kb.loadDetailError')))
      .finally(() => setIsLoading(false));
  }, [token, id]);

  if (isLoading) {
    return <div className="mx-auto max-w-3xl px-4 py-12 text-center text-gray-500">{t('portal.kb.loading')}</div>;
  }

  if (error || !article) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-8">
        <Link to="/portal/kb" className="text-sm text-gray-500 hover:text-gray-700">
          <span className="inline-block rtl:rotate-180">&larr;</span> {t('portal.kb.backToList')}
        </Link>
        <div className="mt-4 rounded-lg bg-red-50 p-6 text-red-700">{error || t('portal.kb.notFound')}</div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <Link to="/portal/kb" className="text-sm text-gray-500 hover:text-gray-700">
        <span className="inline-block rtl:rotate-180">&larr;</span> {t('portal.kb.backToList')}
      </Link>
      <div className="mt-6 rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <div className="mb-1 text-xs font-semibold uppercase text-gray-500">{article.category.name}</div>
        <h1 className="mb-4 text-2xl font-extrabold text-gray-900">{article.title}</h1>
        <p className="whitespace-pre-wrap text-sm text-gray-700">{article.body}</p>
        {article.tags.length > 0 && (
          <div className="mt-4 flex gap-2">
            {article.tags.map((tag) => (
              <span key={tag} className="rounded-full bg-gray-100 px-2.5 py-0.5 text-xs text-gray-600">
                {tag}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

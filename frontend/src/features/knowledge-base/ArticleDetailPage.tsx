import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { getArticle, type Article } from './api';
import { ArticleEditForm } from './ArticleEditForm';

export function ArticleDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { t } = useTranslation();
  const { token } = useAuth();

  const [article, setArticle] = useState<Article | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchArticle = async () => {
    if (!token || !id) return;
    setIsLoading(true);
    setError(null);
    try {
      const data = await getArticle(token, id);
      setArticle(data);
    } catch (err: any) {
      setError(err.message || t('knowledgeBase.loadDetailError'));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchArticle();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, id]);

  if (isLoading) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 text-center text-gray-500">
        {t('knowledgeBase.loading')}
      </div>
    );
  }

  if (error || !article) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-8">
        <Link to="/kb" className="text-sm text-gray-500 hover:text-gray-700">
          <span className="inline-block rtl:rotate-180">&larr;</span> {t('knowledgeBase.backToList')}
        </Link>
        <div className="mt-4 rounded-lg bg-red-50 p-6 text-red-700">
          {error || t('knowledgeBase.notFound')}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <div className="mb-6">
        <Link to="/kb" className="text-sm text-gray-500 hover:text-gray-700">
          <span className="inline-block rtl:rotate-180">&larr;</span> {t('knowledgeBase.backToList')}
        </Link>
      </div>

      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 break-words">
          <h1 className="text-2xl font-extrabold text-gray-900">{article.title}</h1>
          <div className="mt-1 text-sm text-gray-500">
            {article.category.name} &bull; {t('knowledgeBase.author')}: {article.author.full_name}
          </div>
        </div>
        {!isEditing && (
          <button
            type="button"
            onClick={() => setIsEditing(true)}
            className="self-start rounded-md border border-gray-300 bg-white px-4 py-2 font-semibold text-gray-900 shadow-sm hover:bg-gray-50"
          >
            {t('knowledgeBase.edit')}
          </button>
        )}
      </div>

      {isEditing ? (
        <ArticleEditForm
          article={article}
          onSuccess={(updated) => {
            setArticle(updated);
            setIsEditing(false);
          }}
          onCancel={() => setIsEditing(false)}
        />
      ) : (
        <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
          <p className="whitespace-pre-wrap text-sm text-gray-800">{article.body}</p>
          {article.tags.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-1.5">
              {article.tags.map((tag) => (
                <span key={tag} className="rounded-full bg-gray-100 px-2.5 py-1 text-xs text-gray-600">
                  {tag}
                </span>
              ))}
            </div>
          )}
          <div className="mt-4 text-xs text-gray-400">
            {t('knowledgeBase.createdAt')}: {new Date(article.created_at).toLocaleString()} &bull;{' '}
            {t('knowledgeBase.updatedAt')}: {new Date(article.updated_at).toLocaleString()}
          </div>
        </div>
      )}
    </div>
  );
}

import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { createArticle, listArticleCategories, type ArticleCategory } from './api';

export function ArticleCreatePage() {
  const { t } = useTranslation();
  const { token } = useAuth();
  const navigate = useNavigate();

  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [tagsInput, setTagsInput] = useState('');
  const [categories, setCategories] = useState<ArticleCategory[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    listArticleCategories(token).then((res) => setCategories(res.items)).catch(() => undefined);
  }, [token]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setIsSubmitting(true);
    setError(null);
    try {
      const tags = tagsInput
        .split(',')
        .map((tag) => tag.trim())
        .filter(Boolean);
      const created = await createArticle(token, {
        title: title.trim(),
        body: body.trim(),
        category_id: categoryId,
        tags,
      });
      navigate(`/kb/${created.id}`);
    } catch (err: any) {
      setError(err.message || t('knowledgeBase.createError'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <div className="mb-6">
        <Link to="/kb" className="text-sm text-gray-500 hover:text-gray-700">
          <span className="inline-block rtl:rotate-180">&larr;</span> {t('knowledgeBase.backToList')}
        </Link>
        <h1 className="mt-2 text-2xl font-bold text-gray-900">{t('knowledgeBase.createTitle')}</h1>
      </div>

      {error && <div className="mb-6 rounded-lg bg-red-50 p-4 text-red-700">{error}</div>}

      <form onSubmit={handleSubmit} className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <div className="mb-5">
          <label className="mb-1.5 block text-sm font-semibold text-gray-700">{t('knowledgeBase.titleLabel')} *</label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full rounded-md border border-gray-300 px-2.5 py-2.5 text-sm"
          />
        </div>

        <div className="mb-5">
          <label className="mb-1.5 block text-sm font-semibold text-gray-700">{t('knowledgeBase.bodyLabel')} *</label>
          <textarea
            rows={10}
            required
            value={body}
            onChange={(e) => setBody(e.target.value)}
            className="w-full resize-y rounded-md border border-gray-300 p-2.5 font-sans text-sm"
          />
        </div>

        <div className="mb-5">
          <label className="mb-1.5 block text-sm font-semibold text-gray-700">{t('knowledgeBase.categoryLabel')} *</label>
          <select
            required
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            className="w-full rounded-md border border-gray-300 bg-white px-2.5 py-2.5 text-sm"
          >
            <option value="">{t('knowledgeBase.none')}</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div className="mb-6">
          <label className="mb-1.5 block text-sm font-semibold text-gray-700">{t('knowledgeBase.tagsLabel')}</label>
          <input
            type="text"
            value={tagsInput}
            onChange={(e) => setTagsInput(e.target.value)}
            placeholder={t('knowledgeBase.tagsPlaceholder')}
            className="w-full rounded-md border border-gray-300 px-2.5 py-2.5 text-sm"
          />
        </div>

        <div className="flex justify-end gap-3">
          <button
            type="button"
            onClick={() => navigate('/kb')}
            className="rounded-md border border-gray-300 bg-white px-5 py-2.5 font-semibold hover:bg-gray-50"
          >
            {t('knowledgeBase.cancel')}
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="rounded-md bg-blue-600 px-5 py-2.5 font-semibold text-white hover:bg-blue-700 disabled:opacity-70"
          >
            {isSubmitting ? t('knowledgeBase.saving') : t('knowledgeBase.createButton')}
          </button>
        </div>
      </form>
    </div>
  );
}

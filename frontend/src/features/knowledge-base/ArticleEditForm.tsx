import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../auth/AuthContext';
import { updateArticle, type Article } from './api';

interface Props {
  article: Article;
  onSuccess: (updated: Article) => void;
  onCancel: () => void;
}

export function ArticleEditForm({ article, onSuccess, onCancel }: Props) {
  const { t } = useTranslation();
  const { token } = useAuth();

  const [title, setTitle] = useState(article.title);
  const [body, setBody] = useState(article.body);
  const [tagsInput, setTagsInput] = useState(article.tags.join(', '));
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
      const updated = await updateArticle(token, article.id, {
        title: title.trim(),
        body: body.trim(),
        tags,
      });
      onSuccess(updated);
    } catch (err: any) {
      setError(err.message || t('knowledgeBase.updateError'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="mb-6 rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
      <h2 className="mb-4 text-xl font-bold text-gray-900">{t('knowledgeBase.editTitle')}</h2>

      {error && <div className="mb-4 rounded-md bg-red-50 p-3.5 text-sm text-red-700">{error}</div>}

      <div className="mb-4">
        <label className="mb-1 block text-sm font-semibold text-gray-700">{t('knowledgeBase.titleLabel')} *</label>
        <input
          type="text"
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
        />
      </div>

      <div className="mb-4">
        <label className="mb-1 block text-sm font-semibold text-gray-700">{t('knowledgeBase.bodyLabel')} *</label>
        <textarea
          rows={10}
          required
          value={body}
          onChange={(e) => setBody(e.target.value)}
          className="w-full resize-y rounded-md border border-gray-300 p-2.5 font-sans text-sm"
        />
      </div>

      <div className="mb-5">
        <label className="mb-1 block text-sm font-semibold text-gray-700">{t('knowledgeBase.tagsLabel')}</label>
        <input
          type="text"
          value={tagsInput}
          onChange={(e) => setTagsInput(e.target.value)}
          placeholder={t('knowledgeBase.tagsPlaceholder')}
          className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
        />
      </div>

      <div className="flex justify-end gap-3">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-md border border-gray-300 bg-white px-4 py-2 font-semibold hover:bg-gray-50"
        >
          {t('knowledgeBase.cancel')}
        </button>
        <button
          type="submit"
          disabled={isSubmitting}
          className="rounded-md bg-blue-600 px-4 py-2 font-semibold text-white hover:bg-blue-700 disabled:opacity-70"
        >
          {isSubmitting ? t('knowledgeBase.saving') : t('knowledgeBase.save')}
        </button>
      </div>
    </form>
  );
}

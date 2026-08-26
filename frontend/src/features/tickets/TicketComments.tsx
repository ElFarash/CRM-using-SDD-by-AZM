import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../auth/AuthContext';
import { addTicketComment, listTicketComments, type TicketComment } from './api';

interface Props {
  ticketId: string;
}

export function TicketComments({ ticketId }: Props) {
  const { t } = useTranslation();
  const { token } = useAuth();

  const [comments, setComments] = useState<TicketComment[]>([]);
  const [text, setText] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    setIsLoading(true);
    setError(null);
    listTicketComments(token, ticketId)
      .then((res) => setComments(res.items))
      .catch((err) => setError(err.message || t('tickets.comments.loadError')))
      .finally(() => setIsLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, ticketId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !text.trim()) return;
    setIsSubmitting(true);
    setError(null);
    try {
      const created = await addTicketComment(token, ticketId, text.trim());
      setComments([...comments, created]);
      setText('');
    } catch (err: any) {
      setError(err.message || t('tickets.comments.saveError'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="rounded-xl border-2 border-amber-200 bg-amber-50/40 p-6 shadow-sm">
      <h3 className="mb-1 text-lg font-bold text-gray-900">{t('tickets.comments.title')}</h3>
      <p className="mb-4 text-xs font-medium text-amber-700">{t('tickets.comments.subtitle')}</p>

      <form onSubmit={handleSubmit} className="mb-4">
        <textarea
          rows={2}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={t('tickets.comments.addPlaceholder')}
          className="mb-2 w-full resize-y rounded-md border border-amber-200 bg-white p-2.5 font-sans text-sm"
        />
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={isSubmitting || !text.trim()}
            className="rounded-md bg-amber-600 px-4 py-2 font-semibold text-white hover:bg-amber-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting ? t('tickets.saving') : t('tickets.comments.addButton')}
          </button>
        </div>
      </form>

      {error && <div className="mb-3 rounded-md bg-red-50 p-3 text-sm text-red-700">{error}</div>}

      {isLoading ? (
        <div className="p-4 text-center text-sm text-gray-500">{t('tickets.comments.loading')}</div>
      ) : comments.length === 0 ? (
        <p className="text-sm text-amber-700/70">{t('tickets.comments.empty')}</p>
      ) : (
        <div className="flex flex-col gap-2">
          {comments.map((comment) => (
            <div key={comment.id} className="rounded-md border border-amber-200 bg-white p-3">
              <p className="whitespace-pre-wrap text-sm text-gray-800">{comment.text}</p>
              <div className="mt-1 text-xs text-gray-500">
                {t('tickets.comments.by', {
                  author: comment.author.full_name,
                  date: new Date(comment.created_at).toLocaleString(),
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

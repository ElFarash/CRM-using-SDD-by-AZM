import { useState } from 'react';
import { useTranslation } from 'react-i18next';

interface Props {
  onSubmit: (rating: number, comment: string) => Promise<void>;
}

export function CsatRatingForm({ onSubmit }: Props) {
  const { t } = useTranslation();
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (rating < 1) return;
    setError(null);
    setSubmitting(true);
    try {
      await onSubmit(rating, comment);
    } catch (err: any) {
      setError(err.message || t('portal.csat.submitError'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="rounded-xl border border-blue-200 bg-blue-50 p-6">
      <h3 className="mb-3 text-lg font-bold text-gray-900">{t('portal.csat.promptTitle')}</h3>
      <div className="mb-3 flex gap-2">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => setRating(n)}
            className={`h-10 w-10 rounded-full border text-sm font-semibold ${
              n <= rating
                ? 'border-blue-600 bg-blue-600 text-white'
                : 'border-gray-300 bg-white text-gray-600'
            }`}
          >
            {n}
          </button>
        ))}
      </div>
      <textarea
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        placeholder={t('portal.csat.commentPlaceholder') || ''}
        rows={3}
        className="mb-3 w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
      />
      {error && <p className="mb-3 text-sm text-red-600">{error}</p>}
      <button
        type="button"
        onClick={handleSubmit}
        disabled={rating < 1 || submitting}
        className="rounded-md bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {t('portal.csat.submitButton')}
      </button>
    </div>
  );
}
